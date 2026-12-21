/* Se ejecuta DENTRO de LibreSprite. El lanzador define SKYWARD_ROOT.
 * Cada fotograma restaura una base coherente y reconstruye las extremidades.
 * Sorpresa desplaza la figura completa sin separar cabeza, cuello ni accesorios.
 * Coordenadas de edición medidas sobre los originales aprobados, sin modificar éstos.
 */
var root = typeof SKYWARD_ROOT === 'string' ? SKYWARD_ROOT : '.';
var out = root + '/src/arte/animaciones';
var work = root + '/referencia/animaciones-libre/.trabajo';
var stateRows = typeof SKYWARD_SECUENCIAS === 'object' ? SKYWARD_SECUENCIAS.filas : 16;
var chars = [
  {name:'frieren',w:50,h:55,skin:[20,30],eyes:[[14,28,4,5],[23,28,3,5]],mouth:[19,35,3,2],
    sway:[[1,31,6,22],[28,28,3,14]],focus:[43,10],accent:[155,230,221]},
  {name:'fern',w:38,h:44,skin:[17,21],eyes:[[11,18,4,4],[20,18,3,4]],mouth:[17,24,2,1],
    sway:[[1,25,5,15],[25,24,3,15]],focus:[33,6],accent:[194,158,246]},
  {name:'stark',w:59,h:45,skin:[16,22],eyes:[[10,18,4,4],[19,18,3,4]],mouth:[15,24,3,1],
    sway:[[2,9,4,9],[4,34,6,9]],focus:[47,22],accent:[253,190,117]},
  {name:'himmel',w:50,h:80,skin:[22,34],eyes:[[13,30,6,6],[31,30,6,6]],mouth:[23,39,4,2],
    sway:[[2,56,7,18],[41,55,7,19]],focus:[25,65],accent:[136,206,252]},
  {name:'heiter',w:57,h:77,skin:[26,30],eyes:[[14,33,7,5],[30,33,8,5]],mouth:[25,43,5,2],
    sway:[[5,10,5,12],[42,60,7,13]],focus:[14,47],accent:[183,220,148]},
  // El casco de Eisen oculta los ojos y la barba oculta la boca: se anima tela/barba,
  // sin inventar rasgos encima de esas piezas del dibujo.
  {name:'eisen',w:82,h:72,skin:[22,34],eyes:[],mouth:null,
    sway:[[1,51,9,19],[48,55,7,13],[25,58,7,7]],focus:[66,29],accent:[255,213,115]}
];
// Puntos anatómicos, no recortes que se giren. Cabeza, pelo, torso y armas forman
// una única base. Sólo se reconstruyen el brazo libre y las botas visibles.
var anatomy={
  frieren:{top:12,neck:[19,37],shoulder:[12,41],rest:[11,47],book:[20,45],skin:[20,30],radius:2,boots:[[14,50,4,5],[22,50,4,5]],sleeve:[161,150,161],trim:[177,140,66]},
  fern:{top:3,neck:[17,25],shoulder:[10,29],rest:[8,36],book:[17,34],skin:[17,21],radius:2,boots:[[11,41,4,3],[20,41,4,3]],sleeve:[39,32,44],trim:[184,178,181]},
  stark:{top:1,neck:[16,26],shoulder:[9,29],rest:[8,37],book:[17,35],skin:[16,22],radius:2,boots:[[10,40,5,4],[17,40,4,4]],sleeve:[58,56,61],trim:[196,37,43]},
  himmel:{top:0,neck:[25,45],shoulder:[16,53],rest:[22,58],book:[25,60],skin:[22,34],radius:2,boots:[[18,74,7,5],[34,74,7,5]],sleeve:[55,70,132],trim:[231,223,203]},
  heiter:{top:0,neck:[29,47],shoulder:[44,56],rest:[51,57],book:[15,53],skin:[26,30],radius:2,boots:[[25,73,8,4],[38,73,7,4]],sleeve:[56,47,78],trim:[185,138,52],right:true},
  eisen:{top:0,neck:[29,43],shoulder:[15,50],rest:[21,59],book:[34,59],skin:[23,59],radius:2,boots:[[21,68,8,4],[41,68,9,4]],sleeve:[112,119,150],trim:[194,202,222]}
};
// Longitudes nativas según el cuerpo aprobado: no un brazo de adulto escalado
// igual para todos. La manga se afina hacia el puño y la mano conserva su tamaño.
var arms={
  frieren:{upper:4,lower:4.5,shoulder:1.6,elbow:1.5,wrist:1.25,hand:1},
  fern:{upper:4,lower:4.5,shoulder:1.7,elbow:1.5,wrist:1.25,hand:1},
  stark:{upper:4.5,lower:4.5,shoulder:1.7,elbow:1.5,wrist:1.25,hand:1},
  himmel:{upper:6,lower:6,shoulder:2.3,elbow:1.9,wrist:1.5,hand:1.5},
  heiter:{upper:8,lower:9,shoulder:2.4,elbow:2,wrist:1.6,hand:1.5},
  eisen:{upper:6,lower:7,shoulder:2.4,elbow:2,wrist:1.6,hand:1.5}
};
var pc = app.pixelColor;
function rgba(r,g,b,a){return pc.rgba(r,g,b,a === undefined ? 255 : a);}
function sourcePixel(base,x,y){var i=(y*96+x)*4;return rgba(base[i],base[i+1],base[i+2],base[i+3]);}
function put(im,x,y,c){if(x>=0&&y>=0&&x<96&&y<96)im.putPixel(x,y,c);}
function box(im,x,y,w,h,c){for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++)put(im,x+xx,y+yy,c);}
function redrawEyes(im,base,c,ox,oy,level,smile){
  var skin=sourcePixel(base,ox+c.skin[0],oy+c.skin[1]);
  var ink=rgba(56,42,66);
  c.eyes.forEach(function(e){
    var x=ox+e[0],y=oy+e[1],w=e[2],h=e[3];
    var covered=level===2?h:Math.max(1,Math.floor(h/2));
    box(im,x,y,w,covered,skin);
    var lid=y+(level===2?Math.floor(h/2):covered);
    for(var i=0;i<w;i++)put(im,x+i,lid+(smile&&(i===0||i===w-1)?1:0),ink);
  });
}
function redrawMouth(im,base,c,ox,oy,open){
  if(!c.mouth)return;
  var m=c.mouth,x=ox+m[0],y=oy+m[1],w=m[2];
  var skin=sourcePixel(base,ox+c.skin[0],oy+c.skin[1]);
  box(im,x,y,w,m[3]+1,skin);
  var ink=rgba(126,66,77),pink=rgba(239,151,149);
  if(open===1){box(im,x,y,w,2,ink);put(im,x+Math.floor(w/2),y+1,pink);}
  else if(open===2){box(im,x,y,w,3,ink);box(im,x+1,y+2,Math.max(1,w-2),1,pink);}
  else for(var i=0;i<w;i++)put(im,x+i,y+(i===0||i===w-1?0:1),ink);
}
function beardTexture(im,base,c,ox,oy,phase){
  if(!phase)return;
  // Sólo cambian luces DENTRO de mechones opacos. No se desplaza su silueta,
  // no se vacía un rectángulo y no se inventa una boca encima de la barba.
  for(var y=45;y<61;y++)for(var x=25;x<40;x++){
    if((x+y)%4!==0)continue;
    var a=sourcePixel(base,ox+x,oy+y),b=sourcePixel(base,ox+x+(phase>0?1:-1),oy+y);
    if(pc.rgbaA(a)===255&&pc.rgbaA(b)===255&&pc.rgbaR(a)>150&&pc.rgbaG(a)>100&&pc.rgbaB(a)<130&&pc.rgbaR(b)>150&&pc.rgbaG(b)>100&&pc.rgbaB(b)<130)put(im,ox+x,oy+y,b);
  }
}
function line(im,x0,y0,x1,y1,col){
  var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
  for(var k=0;k<=n;k++)put(im,Math.round(x0+(x1-x0)*k/Math.max(1,n)),Math.round(y0+(y1-y0)*k/Math.max(1,n)),col);
}
function disk(im,x,y,r,col){for(var yy=-r;yy<=r;yy++)for(var xx=-r;xx<=r;xx++)if(xx*xx+yy*yy<=r*r+1)put(im,Math.round(x+xx),Math.round(y+yy),col);}
function stroke(im,x0,y0,x1,y1,r,col){var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(var i=0;i<=n;i++)disk(im,x0+(x1-x0)*i/Math.max(1,n),y0+(y1-y0)*i/Math.max(1,n),r,col);}
function taper(im,x0,y0,x1,y1,r0,r1,col){
  var dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy,r=Math.max(r0,r1);
  for(var y=Math.floor(Math.min(y0,y1)-r);y<=Math.ceil(Math.max(y0,y1)+r);y++)for(var x=Math.floor(Math.min(x0,x1)-r);x<=Math.ceil(Math.max(x0,x1)+r);x++){
    var t=len?Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/len)):0;
    var radius=r0+(r1-r0)*t,rx=x-x0-dx*t,ry=y-y0-dy*t;
    if(rx*rx+ry*ry<=radius*radius)put(im,x,y,col);
  }
}
function cloth(im,points,col){
  var lo=96,hi=0;points.forEach(function(p){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);});
  for(var y=Math.floor(lo);y<=Math.ceil(hi);y++){
    var xs=[];for(var i=0;i<points.length;i++){
      var a=points[i],b=points[(i+1)%points.length];
      if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    xs.sort(function(a,b){return a-b;});
    for(var j=0;j+1<xs.length;j+=2)line(im,Math.ceil(xs[j]),y,Math.floor(xs[j+1]),y,col);
  }
  for(var k=0;k<points.length;k++){var a=points[k],b=points[(k+1)%points.length];line(im,Math.round(a[0]),Math.round(a[1]),Math.round(b[0]),Math.round(b[1]),col);}
}
// Una única silueta de tela. El pliegue interior no dibuja dos cilindros ni
// discos articulados. El hombro aprobado queda delante de la nueva manga.
function sleeveShape(sx,sy,ex,ey,hx,hy,r0,r1,r2){
  var ux=ex-sx,uy=ey-sy,ul=Math.max(.1,Math.sqrt(ux*ux+uy*uy));
  var vx=hx-ex,vy=hy-ey,vl=Math.max(.1,Math.sqrt(vx*vx+vy*vy));
  var n1=[-uy/ul,ux/ul],n2=[-vy/vl,vx/vl];
  var nx=n1[0]+n2[0],ny=n1[1]+n2[1],nl=Math.max(.1,Math.sqrt(nx*nx+ny*ny));nx/=nl;ny/=nl;
  var m=Math.min(r1*1.25,r1/Math.max(.5,nx*n1[0]+ny*n1[1]));
  return [[sx+n1[0]*r0,sy+n1[1]*r0],[ex+nx*m,ey+ny*m],[hx+n2[0]*r2,hy+n2[1]*r2],
    [hx-n2[0]*r2,hy-n2[1]*r2],[ex-nx*m,ey-ny*m],[sx-n1[0]*r0,sy-n1[1]*r0]];
}
// Dos huesos de longitud constante, codo al lado exterior/inferior del torso.
// El alcance se limita ANTES de dibujar: ni saludo ni baile alargan el brazo.
function articulate(a,b,hx,hy){
  var sx=a.shoulder[0],sy=a.shoulder[1],dx=hx-sx,dy=hy-sy;
  var len=Math.sqrt(dx*dx+dy*dy),min=Math.abs(b.upper-b.lower)+.5,max=b.upper+b.lower-.4;
  if(len<.01){dx=a.right?1:-1;dy=1;len=Math.sqrt(2);}
  var distance=Math.max(min,Math.min(max,len)),ux=dx/len,uy=dy/len;
  hx=sx+ux*distance;hy=sy+uy*distance;
  var along=(b.upper*b.upper-b.lower*b.lower+distance*distance)/(2*distance);
  var across=Math.sqrt(Math.max(0,b.upper*b.upper-along*along));
  var e1=[sx+ux*along-uy*across,sy+uy*along+ux*across];
  var e2=[sx+ux*along+uy*across,sy+uy*along-ux*across];
  var dir=a.right?1:-1;
  var score1=(e1[0]-sx)*dir*.65+e1[1]-sy,score2=(e2[0]-sx)*dir*.65+e2[1]-sy;
  var elbow=score1>score2?e1:e2;
  return {sx:sx,sy:sy,ex:elbow[0],ey:elbow[1],hx:hx,hy:hy};
}
function closest(base,rgb){var best=Infinity,chosen;for(var i=0;i<base.length;i+=4){if(base[i+3]<250)continue;var d=Math.pow(base[i]-rgb[0],2)+Math.pow(base[i+1]-rgb[1],2)+Math.pow(base[i+2]-rgb[2],2);if(d<best){best=d;chosen=rgba(base[i],base[i+1],base[i+2]);}}return chosen;}
function colors(base,c,ox,oy){
  if(c.paint)return c.paint;var a=anatomy[c.name];
  return c.paint={ink:closest(base,[24,20,29]),sleeve:closest(base,a.sleeve),light:closest(base,a.sleeve.map(function(v){return Math.min(255,v+32);})),trim:closest(base,a.trim),skin:sourcePixel(base,ox+a.skin[0],oy+a.skin[1]),skinShade:closest(base,[211,144,126]),boot:closest(base,c.name==='eisen'?[105,66,52]:[48,45,64]),shine:closest(base,c.name==='eisen'?[166,111,80]:[91,86,115])};
}
// Reconstruye lo que tapaba el brazo original. Las coletas, la barba, la capa y
// las armas NO se mueven ni se borran como parte de ese brazo. El fondo oculto se
// repone con píxeles de la misma prenda, antes de dibujar manga, puño y mano.
function underArm(im,base,c,ox,oy,shift){
  shift=shift||0;
  function copy(x,y,sx,sy){put(im,ox+x+shift,oy+y,sourcePixel(base,ox+sx,oy+sy));}
  function clear(x,y){put(im,ox+x+shift,oy+y,rgba(0,0,0,0));}
  var x,y;
  if(c.name==='frieren')for(y=43;y<=49;y++)for(x=8;x<=13;x++){if(x>=12)copy(x,y,15,y);else clear(x,y);}
  if(c.name==='fern')for(y=30;y<=38;y++)for(x=5;x<=11;x++){
    var i=((oy+y)*96+ox+x)*4;
    if(base[i+2]>base[i]*1.2&&base[i+2]>base[i+1]*1.3&&base[i+2]>35)continue; // cabello violeta delante
    if(x>=8)copy(x,y,12,y);else clear(x,y);
  }
  if(c.name==='stark')for(y=31;y<=38;y++)for(x=5;x<=10;x++){if(x>=9)copy(x,y,11,y);else clear(x,y);}
  if(c.name==='himmel')for(y=54;y<=61;y++)for(x=13;x<=23;x++){
    copy(x,y,18+(x%3),63+(y%3)); // reconstrucción de la túnica azul, bajo el antebrazo
  }
  if(c.name==='heiter')for(y=53;y<=69;y++)for(x=42;x<=56;x++){
    if(x<47&&y<56)continue;
    if(y>=56&&y<=64&&x<=50)copy(x,y,37+(x%3),y); // Tela oscura, no copiar el oro del puño viejo.
    else if(y===65&&x<=46)copy(x,y,38,y);
    else if(y>=66&&x<=43)copy(x,y,38,y);
    else clear(x,y);
  }
  if(c.name==='eisen'){
    for(y=55;y<=64;y++)for(x=15;x<=27;x++){
      var i=((oy+y)*96+ox+x)*4,r=base[i],g=base[i+1],b=base[i+2];
      // Los mechones dorados siguen sobre la capa y ocultan la unión del brazo.
      if(r>140&&g>95&&b<125)continue;
      if(x<21)copy(x,y,8,y);else copy(x,y,33,y);
    }
    // Continuidad del mango que estaba detrás del puño: contorno y madera.
    stroke(im,ox+14+shift,oy+65,ox+30+shift,oy+54,2,closest(base,[35,22,25]));
    stroke(im,ox+14+shift,oy+65,ox+30+shift,oy+54,1,closest(base,[115,71,47]));
  }
}
function drawArm(im,base,c,ox,oy,p){
  var a=anatomy[c.name],b=arms[c.name],pal=colors(base,c,ox-(p.dx||0),oy),dir=a.right?1:-1;
  var sx=a.shoulder[0],sy=a.shoulder[1],hx=a.rest[0],hy=a.rest[1],ex=sx+dir*3,ey=sy+5;
  if(p.hand){hx=p.hand[0];hy=p.hand[1];ex=p.elbow?p.elbow[0]:sx+dir*4;ey=p.elbow?p.elbow[1]:(sy+hy)/2+3;}
  else if(p.walk){hx+=p.swing;ex+=p.swing*.5;hy-=Math.abs(p.swing)*.25;}
  else if(p.book){hx=a.book[0]+dir*p.bookWidth;hy=a.book[1]+3;ex=sx+dir*5;ey=sy+6;}
  else if(p.armY){var t=Math.min(1,Math.abs(p.arm)/65);hx+=(a.neck[0]+dir*7-hx)*t;hy+=(a.neck[1]+2-hy)*t;ex=(sx+hx)/2+dir*2;ey=(sy+hy)/2+3;}
  else {var t=Math.min(1,Math.max(0,p.arm)/92),reach=b.upper+b.lower;hx+=(sx+dir*reach*.45-hx)*t;hy+=(sy-reach*.72-hy)*t;hx+=dir*Math.max(0,p.arm-92)/30;}
  var bones=articulate(a,b,hx,hy);sx=bones.sx;sy=bones.sy;ex=bones.ex;ey=bones.ey;hx=bones.hx;hy=bones.hy;
  cloth(im,sleeveShape(ox+sx,oy+sy,ox+ex,oy+ey,ox+hx,oy+hy,b.shoulder,b.elbow,b.wrist),pal.ink);
  cloth(im,sleeveShape(ox+sx,oy+sy,ox+ex,oy+ey,ox+hx,oy+hy,Math.max(.4,b.shoulder-.9),Math.max(.4,b.elbow-.9),Math.max(.35,b.wrist-.8)),pal.sleeve);
  var vx=hx-ex,vy=hy-ey,len=Math.max(1,Math.sqrt(vx*vx+vy*vy)),cx=hx-vx/len*1.7,cy=hy-vy/len*1.7;
  // El puño sigue el borde de la prenda, no rodea la mano como una articulación.
  line(im,Math.round(ox+cx-vy/len*.7),Math.round(oy+cy+vx/len*.7),Math.round(ox+cx+vy/len*.7),Math.round(oy+cy-vx/len*.7),pal.trim);
  for(var py=-2;py<=0;py++)for(var px=-1;px<=1;px++){
    var shoulderPixel=sourcePixel(base,ox-(p.dx||0)+sx+px,oy+sy+py);
    if(pc.rgbaA(shoulderPixel)>0)put(im,ox+sx+px,oy+sy+py,shoulderPixel);
  }
  hx=Math.round(hx);hy=Math.round(hy);
  put(im,ox+hx,oy+hy,pal.skin);
  put(im,ox+hx+dir,oy+hy,pal.skinShade);
  put(im,ox+hx,oy+hy-1,pal.skin);
  if(b.hand>1){put(im,ox+hx+dir,oy+hy-1,pal.skin);put(im,ox+hx-dir,oy+hy,pal.skinShade);}
  if(p.open||(!p.walk&&!p.book&&!p.armY&&p.arm>65)){
    put(im,ox+hx,oy+hy-1,pal.skin);
    put(im,ox+hx+dir,oy+hy-1,pal.skin);
    put(im,ox+hx,oy+hy-2,pal.skin); // palma pequeña, dedos juntos
    put(im,ox+hx+dir,oy+hy,pal.skinShade);
  }
  return [ox+hx,oy+hy];
}
function walkFeet(im,base,c,ox,oy,f,dance){
  var a=anatomy[c.name],pal=colors(base,c,ox,oy),xs=dance?[-2,-3,-1,2,3,1,-2,-1]:[-2,-1,1,2,2,1,-1,-2],ys=dance?[0,-2,-3,0,0,-3,-2,0]:[0,-1,-2,-1,0,0,0,0];
  a.boots.forEach(function(b,j){
    var phase=(f+j*4)%8,dx=xs[phase],dy=ys[phase],half=Math.floor(b[2]/2),bottom=b[1]+b[3]-1;
    // Sólo la bota visible bajo el dobladillo. Ni barba, ni faldón, ni espada.
    for(var y=b[1];y<=bottom;y++)for(var x=b[0]-half;x<=b[0]+half;x++)put(im,ox+x,oy+y,rgba(0,0,0,0));
    var tx=b[0]+dx,ty=bottom+dy;
    // Pantorrilla conectada al punto fijo bajo la ropa y bota reconstruida.
    stroke(im,ox+b[0],oy+b[1]-1,ox+tx,oy+ty-1,Math.max(1,half-1),pal.ink);
    stroke(im,ox+b[0],oy+b[1],ox+tx,oy+ty-1,Math.max(0,half-2),pal.boot);
    box(im,ox+tx-half,oy+ty-1,half*2+1,2,pal.ink);
    line(im,ox+tx-half+1,oy+ty-1,ox+tx+half-1,oy+ty-1,pal.shine);
    // Solapa un píxel con el dobladillo: no aparece una ranura al levantar el pie.
    for(var x=b[0]-half;x<=b[0]+half;x++){
      var old=sourcePixel(base,ox+x,oy+b[1]-1);if(pc.rgbaA(old)>0)put(im,ox+x,oy+b[1]-1,old);
    }
  });
}
function pose(im,base,c,ox,oy,p){
  im.putImageData(new Uint8Array(base));
  // En sorpresa retrocede la figura completa, sin separar cabeza y cuello.
  if(p.dx){im.putImageData(new Uint8Array(96*96*4));for(var y=0;y<96;y++)for(var x=0;x<96;x++){var pix=sourcePixel(base,x,y);if(pc.rgbaA(pix)>0)put(im,x+p.dx,y,pix);}}
  var localX=ox+(p.dx||0);
  var hand;
  if(p.arm||p.book||p.walk||p.hand){
    // La reconstrucción toma siempre los píxeles base sin desplazar.
    underArm(im,base,c,ox,oy,p.dx||0);
    hand=drawArm(im,base,c,localX,oy,p);
  }
  if(p.walk)walkFeet(im,base,c,ox,oy,p.frame,p.dance);
  return {hand:hand};
}
function headPoint(a,q,ox,oy,x,y,p){return [ox+x+(p.dx||0),oy+y];}
function face(im,base,c,ox,oy,head,p,mode){
  var a=anatomy[c.name],skin=sourcePixel(base,ox+a.skin[0],oy+a.skin[1]),ink=rgba(56,42,66);
  c.eyes.forEach(function(e){
    // Se pintan en coordenadas locales de la cabeza y luego se articulan junto a ella.
    for(var y=0;y<e[3]+1;y++)for(var x=0;x<e[2];x++){
      var color=skin;
      if(mode==='wide'){
        color=rgba(252,243,230);
        if(x===Math.floor(e[2]/2)&&y>0&&y<e[3])color=ink;
        if(y===0)color=ink;
      }else if(y===Math.floor(e[3]/2))color=ink;
      var at=headPoint(a,head,ox,oy,e[0]+x,e[1]+y,p);put(im,at[0],at[1],color);
    }
  });
  if(mode==='wide'&&c.mouth){
    var at=headPoint(a,head,ox,oy,c.mouth[0]+1,c.mouth[1],p);
    box(im,at[0],at[1],2,3,rgba(126,66,77));
  }
}
function openBook(im,x,y,phase,opening,skin){
  var ink=rgba(56,42,66),cover=rgba(104,69,102),gold=rgba(219,181,112),paper=rgba(248,237,209),shade=rgba(192,170,146);
  var half=3+Math.round(10*opening);
  box(im,x-half-1,y-5,half*2+3,13,ink);
  box(im,x-half,y-4,half*2+1,11,cover);
  box(im,x-half+1,y-3,half-1,8,paper);box(im,x+1,y-3,half-1,8,paper);
  line(im,x,y-3,x,y+6,gold);
  for(var j=0;j<3;j++){line(im,x-half+2,y-1+j*2,x-3,y-1+j*2,shade);line(im,x+3,y-1+j*2,x+half-2,y-1+j*2,shade);}
  if(phase>0&&phase<1){
    var edge=x+Math.round((half-1)*Math.cos(phase*Math.PI));
    for(var yy=0;yy<8;yy++)line(im,x,y-3+yy,edge,y-5-Math.round(Math.sin(phase*Math.PI)*3)+yy,paper);
    line(im,edge,y-5-Math.round(Math.sin(phase*Math.PI)*3),edge,y+2-Math.round(Math.sin(phase*Math.PI)*3),shade);
  }
  // La mano que sostiene el libro pertenece al brazo reconstruido. No se añaden
  // manos sueltas encima de la figura original (que conserva la otra mano).
}
// Accesorios dibujados píxel a píxel para cada actuación. Los espacios dejan ver
// la figura que está detrás; nunca se borran rectángulos del personaje para hacer
// aparecer una mordida, un pañuelo o un objeto.
var propPixels={
  roll:['..bbbb..','.bggggb.','bgllgggb','bggbgbgb','.bggggb.','..bbbb..'],
  cake:['...p...','..ppp..','.lllll.','bwwwwwb','bgllggb','.bbbbb.'],
  drumstick:['..bbb..','.bgggb.','bggllgb','.bgggb.','..bwb..','...ww..','..w..w.'],
  apple:['...s..','..ss..','.rrrr.','rrllrr','rrrrrr','.rrrr.','..bb..'],
  soup:['..w.w..','...w...','bbbbbbb','bggggbb','bllllbb','.bggbb.','..bbb..'],
  bread:['.bbbbbb.','bggggggb','bglglglb','bggggggb','.bbbbbb.'],
  tissue:['...ww...','..wwww..','.wwllww.','wwllllww','.wwllww.','..wwww..','...ww...'],
  grimoire:['bbbbbb','bvvvvb','bvggvb','bvlgvb','bvggvb','bvvvvb','bggggb','bllllb'],
  crystal:['..l..','.lll.','llvll','lvvvl','.vvv.','..v..'],
  medal:['r...r','.r.r.','..r..','.ggg.','gglgg','.ggg.','..g..'],
  flower:['..uuu..','.uuuuu.','uulgluu','.uuuuu.','..usu..','...s...','.s.s...','..ss...'],
  mug:['.bbbbbb..','blggggbb.','blggggb.b','blggggb.b','blggggbb.','.bgggb...','..bbb....'],
  stone:['..bbbb..','.bccccb.','bcclcccb','bcclcccb','.bcccb..','..bbb...'],
};
function heldProp(im,c,hand,name,bite){
  var u=c.h>60&&name!=='mug'?2:1,rows=propPixels[name],width=rows[0].length;
  var palette={b:rgba(55,42,52),g:rgba(206,157,82),l:rgba(252,230,185),w:rgba(249,240,220),p:rgba(225,144,166),r:rgba(188,65,85),s:rgba(89,140,98),v:rgba(152,111,187),u:rgba(95,151,202),c:rgba(137,147,156)};
  if(name==='mug')palette.g=rgba(139,169,194); // Cerámica azul, distinta del ribete dorado de la manga.
  var x=Math.round(hand[0]-width*u/2),y=Math.round(hand[1]-rows.length*u+1);
  for(var yy=0;yy<rows.length;yy++)for(var xx=0;xx<rows[yy].length;xx++){
    if(bite&&yy<2&&xx>=width-3)continue;
    var color=palette[rows[yy].charAt(xx)];if(color)box(im,x+xx*u,y+yy*u,u,u,color);
  }
  if(name==='mug'){
    put(im,hand[0]+1,hand[1]-1,c.paint.skin);
    put(im,hand[0]+1,hand[1],c.paint.skinShade); // Dedos delante de la taza; no parece otro puño dorado.
  }
}
function interpolate(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
function handPose(im,base,c,ox,oy,target,extra){
  var p=extra||{};p.hand=target;return pose(im,base,c,ox,oy,p).hand;
}
function playful(im,base,c,ox,oy,row,f){
  var a=anatomy[c.name],dir=a.right?1:-1,u=c.h>60?2:1;
  var mouth=c.mouth?[c.mouth[0]+Math.floor(c.mouth[2]/2),c.mouth[1]]:[a.neck[0],a.neck[1]+1];
  var ease=[0,.25,.65,1,1,.75,.3,0][f],hand,at,col=rgba(c.accent[0],c.accent[1],c.accent[2]);
  if(row===10){ // Reír: gestos distintos de la mano y expresión, sin cabeza recortada.
    var where={frieren:[17,39],fern:[16,27],stark:[13,33],himmel:[25,52],heiter:[43,48],eisen:[28,57]}[c.name];
    at=interpolate(a.rest,where,ease);at[1]+=f>=2&&f<=5?(f%2?1:-1):0;
    hand=handPose(im,base,c,ox,oy,at);
    if(f>=2&&f<=5){redrawEyes(im,base,c,ox,oy,2,true);redrawMouth(im,base,c,ox,oy,f%2?2:0);}
    if(c.name==='eisen')beardTexture(im,base,c,ox,oy,f%2?1:-1);
    if(c.name==='heiter')heldProp(im,c,hand,'mug',false);
  }
  if(row===11){ // Comer: el mismo alimento sube con la mano y vuelve ya mordido.
    var meal={frieren:'roll',fern:'cake',stark:'drumstick',himmel:'apple',heiter:'soup',eisen:'bread'}[c.name];
    var target=[mouth[0]+dir*2,mouth[1]+4*u];
    hand=handPose(im,base,c,ox,oy,interpolate(a.rest,target,ease));
    if(f===2||f===3)redrawMouth(im,base,c,ox,oy,2);
    if(f===4||f===5){redrawEyes(im,base,c,ox,oy,1,false);redrawMouth(im,base,c,ox,oy,f===4?0:1);}
    heldProp(im,c,hand,meal,f>=4&&c.name!=='heiter');
    if(c.name==='eisen'&&f>=3&&f<=5)beardTexture(im,base,c,ox,oy,f%2?1:-1);
  }
  if(row===12){ // Bailar: apoyos alternados dibujados y brazo que marca el compás.
    var reach=arms[c.name].upper+arms[c.name].lower,side=[0,.35,.65,.4,.2,.6,.35,0][f];
    at=[a.shoulder[0]+dir*reach*side,a.shoulder[1]-reach*(f%2?.55:.25)];
    hand=handPose(im,base,c,ox,oy,at,{walk:true,dance:true,frame:f,open:true});
    if(f===2||f===4)redrawEyes(im,base,c,ox,oy,2,true);
    if(f>=2&&f<=5)redrawMouth(im,base,c,ox,oy,f%2?1:0);
  }
  if(row===13){ // Estornudar: preparación, pañuelo en la nariz, golpe breve y recuperación.
    var approach=[0,.15,.5,.9,1,.6,.2,0][f];
    hand=handPose(im,base,c,ox,oy,interpolate(a.rest,[mouth[0],mouth[1]+2*u],approach));
    if(f===1||f===2){redrawEyes(im,base,c,ox,oy,1,false);redrawMouth(im,base,c,ox,oy,1);}
    if(f===3||f===4){redrawEyes(im,base,c,ox,oy,2,false);redrawMouth(im,base,c,ox,oy,2);}
    heldProp(im,c,hand,'tissue',false);
    if(c.name==='eisen'&&f>=3&&f<=5)beardTexture(im,base,c,ox,oy,f===4?1:-1);
  }
  if(row===14){ // Bostezar: mano frente a la boca, párpados pesados y salida gradual.
    var stretch=[0,.2,.7,1,1,.65,.2,0][f];
    hand=handPose(im,base,c,ox,oy,interpolate(a.rest,[mouth[0]+dir*3,mouth[1]+3*u],stretch));
    if(f>=2&&f<=5){redrawEyes(im,base,c,ox,oy,f===3||f===4?2:1,false);redrawMouth(im,base,c,ox,oy,2);}
    if(f===6)redrawEyes(im,base,c,ox,oy,1,false);
    if(c.name==='eisen')beardTexture(im,base,c,ox,oy,f%2?1:-1);
  }
  if(row===15){ // Presumir: cada personaje enseña un objeto propio con una mano enlazada.
    var treasure={frieren:'grimoire',fern:'crystal',stark:'medal',himmel:'flower',heiter:'mug',eisen:'stone'}[c.name];
    var target=[a.shoulder[0]+dir*5,a.neck[1]+2*u];
    hand=handPose(im,base,c,ox,oy,interpolate(a.rest,target,ease));
    heldProp(im,c,hand,treasure,false);
    if(f>=3&&f<=5){
      if(c.name==='himmel'||c.name==='fern'){
        var one={eyes:c.eyes.slice(0,1),skin:c.skin};redrawEyes(im,base,one,ox,oy,2,true);
      }else redrawEyes(im,base,c,ox,oy,1,true);
      redrawMouth(im,base,c,ox,oy,0);
    }
  }
}
function acting(im,base,c,ox,oy,row,f){
  if(row!==9&&(f===0||f===7))return; // Caminar es cíclico, sin doble pausa neutral.
  if(row>=10){playful(im,base,c,ox,oy,row,f);return;}
  var a=anatomy[c.name],p={},head,col=rgba(c.accent[0],c.accent[1],c.accent[2]);
  var cx=ox+a.neck[0],cy=oy+a.top;
  if(row===4){
    p={arm:[0,35,92,115,93,65,20,0][f],head:[0,-1,-3,-4,-3,-2,0,0][f]};
    pose(im,base,c,ox,oy,p);
  }
  if(row===5){
    var openness=[0,.35,1,1,1,1,.35,0][f],flip=[0,0,0,.2,.55,.9,0,0][f];
    if(c.name==='heiter'){
      // Ya sostiene un libro en el original: se pasa ESA página. Superponer
      // otro libro dejaba dos lomos/páginas visibles y duplicaba el accesorio.
      if(f>=2&&f<=5)redrawEyes(im,base,c,ox,oy,1,false);
      if(flip>0){
        var edge=14+Math.round(9*Math.cos(flip*Math.PI)),top=41-Math.round(3*Math.sin(flip*Math.PI));
        var paper=closest(base,[247,229,195]),shade=closest(base,[178,138,93]);
        for(var yy=0;yy<6;yy++)line(im,ox+14,oy+44+yy,ox+edge,oy+top+yy,paper);
        line(im,ox+edge,oy+top,ox+edge,oy+top+5,shade);
      }
      return;
    }
    p={book:true,bookWidth:3+Math.round(10*openness)};
    head=pose(im,base,c,ox,oy,p);
    openBook(im,ox+a.book[0],oy+a.book[1],flip,openness,sourcePixel(base,ox+a.skin[0],oy+a.skin[1]));
  }
  if(row===6){
    p={head:[0,3,6,9,9,7,3,0][f],headY:f>=2&&f<=5?1:0};
    head=pose(im,base,c,ox,oy,p);face(im,base,c,ox,oy,head,p,'closed');
    if(c.name==='eisen')beardTexture(im,base,c,ox,oy,f===3||f===4?1:-1);
  }
  if(row===7){
    p={dx:[0,-1,-3,-2,-1,0,0,0][f],headY:[0,-1,-3,-2,-1,0,0,0][f],head:[0,-2,-5,-4,-2,0,0,0][f],arm:[0,10,40,30,20,10,0,0][f]};
    head=pose(im,base,c,ox,oy,p);face(im,base,c,ox,oy,head,p,'wide');
  }
  if(row===8){
    p={head:[0,-2,-4,-5,-4,-3,-1,0][f],arm:[0,-20,-55,-70,-65,-50,-15,0][f],armY:f>=2&&f<=5?-4:0};
    head=pose(im,base,c,ox,oy,p);
  }
  if(row===9){
    p={walk:true,frame:f,swing:[0,1,2,1,0,-1,-2,-1][f]};
    pose(im,base,c,ox,oy,p);
  }
}
console.log('GENERADOR_LIBRESPRITE',app.platform,app.version);
chars.forEach(function(c){
  var doc=app.open(work+'/base-'+c.name+'.png');
  var sp=doc.sprite,im=sp.layer(0).cel(0).image;
  if(im.width!==96||im.height!==96)throw new Error('Canvas inesperado '+c.name+' '+im.width+'x'+im.height);
  var base=new Uint8Array(im.getImageData());
  var ox=Math.floor((96-c.w)/2),oy=88-c.h;
  for(var row=0;row<stateRows;row++)for(var f=0;f<8;f++){
    im.putImageData(new Uint8Array(base));
    if(row===0){
      if(f===2||f===4)redrawEyes(im,base,c,ox,oy,1,false);
      if(f===3)redrawEyes(im,base,c,ox,oy,2,false);
      if(c.name==='eisen')beardTexture(im,base,c,ox,oy,f===2||f===3?1:f===4?-1:0);
    }
    if(row===1){
      if(f!==0&&f!==7)redrawMouth(im,base,c,ox,oy,f%3);
      if(f===5)redrawEyes(im,base,c,ox,oy,2,false);
      if(c.name==='eisen'&&f>0&&f<7)beardTexture(im,base,c,ox,oy,f%2?1:-1);
    }
    if(row===2){
      if(f>0&&f<7){
        pose(im,base,c,ox,oy,{arm:[0,20,55,70,55,65,20,0][f]});
        redrawEyes(im,base,c,ox,oy,2,true);
        redrawMouth(im,base,c,ox,oy,f%2?2:0);
      }
    }
    if(row===3){
      if(f>0&&f<7){
        var a=anatomy[c.name],reach=arms[c.name].upper+arms[c.name].lower,dir=a.right?1:-1,amount=[0,.25,.6,1,.8,.55,.2,0][f];
        handPose(im,base,c,ox,oy,interpolate(a.rest,[a.shoulder[0]+dir*reach*.7,a.shoulder[1]-reach*.2],amount),{open:f>=3&&f<=5});
      }
      if(f===1||f===2)redrawEyes(im,base,c,ox,oy,2,false);
      if(f===3||f===4)redrawMouth(im,base,c,ox,oy,1);
    }
    if(row>=4)acting(im,base,c,ox,oy,row,f);
    sp.commit();
    sp.saveAs(work+'/'+c.name+'-'+('000'+(row*8+f)).slice(-3)+'.png');
  }
  doc.close();
   console.log('DIBUJADO',c.name,(stateRows*8)+' fotogramas 96x96');
});
