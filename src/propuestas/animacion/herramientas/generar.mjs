/** Free LibreSprite renders every pixel; Node orchestrates and sets ASE frame timing. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const root=path.resolve(dir, '../../..')
const work=path.join(root,'referencia/propuestas-animacion/.trabajo')
const exe=process.env.LIBRESPRITE_BIN||path.join(process.env.LOCALAPPDATA,'Programs/LibreSprite/libresprite.exe')
const run=(...args)=>execFileSync(exe,args,{cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:16000000})
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const original=path.join(root,'src/arte/chibi/frieren.png'), before=hash(original)
fs.mkdirSync(work,{recursive:true})
fs.mkdirSync(path.join(dir,'arte'),{recursive:true})
run('-b',original,'--crop','-30,-20,112,96','--save-as',path.join(work,'lienzo.png'))
fs.writeFileSync(path.join(work,'ejecutar.js'),`var SKYWARD_ROOT=${JSON.stringify(root.replaceAll('\\','/'))};var SKYWARD_WORK=${JSON.stringify(work.replaceAll('\\','/'))};\n`+fs.readFileSync(path.join(dir,'herramientas/dibujar.js'),'utf8'))
const log=run('-b','--script',path.join(work,'ejecutar.js'))
fs.writeFileSync(path.join(work,'dibujo.log'),log)
if(!log.includes('DEMO_DIBUJADA magia 24'))throw Error('LibreSprite did not finish drawing')
const timing={
  tranquila:[1100,400,140,110,110,130,220,250,180,100,100,100,140,130,130,130,160,110,100,100,250,350,450,1000],
  mimico:[1000,400,150,150,150,180,180,180,220,550,100,80,100,140,110,140,180,220,300,400,300,250,200,1000],
  magia:[1100,450,140,130,150,220,160,120,100,100,100,140,240,180,140,140,130,130,150,180,250,300,400,1000],
}
const meta={ancho:112,alto:96,columnas:8,filas:3,editor:'LibreSprite 1.1-dev',originalSHA256:before,propuestas:{}}
for(const [id,duraciones]of Object.entries(timing)){
  const file=path.join(dir,'arte',id+'.aseprite')
  run('-b',path.join(work,id+'-00.png'),'--save-as',file)
  const ase=fs.readFileSync(file)
  if(ase.readUInt16LE(6)!==24)throw Error('Incorrect frame count: '+id)
  let off=128
  for(let i=0;i<24;i++){ase.writeUInt16LE(duraciones[i],off+8);off+=ase.readUInt32LE(off)}
  fs.writeFileSync(file,ase)
  run('-b',file,'--sheet-type','rows','--sheet-width','896','--sheet-height','288','--sheet',path.join(dir,'arte',id+'.png'),'--data',path.join(dir,'arte',id+'.json'),'--format','json-array')
  const data=JSON.parse(fs.readFileSync(path.join(dir,'arte',id+'.json'),'utf8'))
  if(data.frames.length!==24||data.frames.some((f,i)=>f.duration!==duraciones[i]||f.frame.x!==(i%8)*112||f.frame.y!==Math.floor(i/8)*96))throw Error('Invalid export '+id)
  const unique=new Set(Array.from({length:24},(_,i)=>hash(path.join(work,`${id}-${String(i).padStart(2,'0')}.png`)))).size
  meta.propuestas[id]={duraciones,segundos:duraciones.reduce((a,b)=>a+b,0)/1000,fotogramas:24,fotogramasUnicos:unique}
  console.log(`${id}:24 frames,${unique} unique,${meta.propuestas[id].segundos}s`)
}
if(hash(original)!==before)throw Error('Original asset changed')
fs.writeFileSync(path.join(dir,'secuencias.json'),JSON.stringify(meta,null,2)+'\n')
fs.writeFileSync(path.join(dir,'arte/versiones.json'),JSON.stringify({algoritmo:'sha256',archivos:Object.fromEntries(Object.keys(timing).map(id=>[id+'.png',hash(path.join(dir,'arte',id+'.png'))]))},null,2)+'\n')
console.log('Original Frieren unchanged; three LibreSprite demos exported')
