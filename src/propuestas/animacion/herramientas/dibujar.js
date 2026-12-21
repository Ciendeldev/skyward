/* Dibujo ejecutado en LibreSprite. El PNG aprobado permanece intacto; la figura
 * continua, las mangas, las manos, el libro, el cofre y la magia se componen por
 * fotograma. Magia y Mímico también se utilizan como escenas de la aplicación. */
var W=112,H=96,root=SKYWARD_ROOT,work=SKYWARD_WORK;
var pc=app.pixelColor;
function color(r,g,b,a){return pc.rgba(r,g,b,a===undefined?255:a);}
var ink=color(48,42,62),gold=color(190,143,75),goldLight=color(238,205,135);
var page=color(238,229,193),paperShadow=color(178,166,135),leather=color(78,71,91);
var blue=color(115,189,183),pale=color(212,246,224),wood=color(115,73,64);
var d=app.open(root+'/src/arte/chibi/frieren.png');
var original=new Uint8Array(d.sprite.layer(0).cel(0).image.getImageData());d.close();
var output=app.open(work+'/lienzo.png'),sp=output.sprite,im=sp.layer(0).cel(0).image;
var clear=new Uint8Array(W*H*4);
function put(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<W&&y<H)im.putPixel(x,y,c);}
function rect(x,y,w,h,c){for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++)put(x+xx,y+yy,c);}
function line(x0,y0,x1,y1,c){var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(var k=0;k<=n;k++)put(x0+(x1-x0)*k/Math.max(1,n),y0+(y1-y0)*k/Math.max(1,n),c);}
function poly(points,c){var low=H,high=0;for(var n=0;n<points.length;n++){low=Math.min(low,points[n][1]);high=Math.max(high,points[n][1]);}for(var y=Math.floor(low);y<=Math.ceil(high);y++){var xs=[];for(var p=0;p<points.length;p++){var a=points[p],b=points[(p+1)%points.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort(function(a,b){return a-b;});for(var j=0;j<xs.length;j+=2)line(Math.ceil(xs[j]),y,Math.floor(xs[j+1]),y,c);}}
function ellipse(x,y,rx,ry,c){for(var yy=-ry;yy<=ry;yy++)for(var xx=-rx;xx<=rx;xx++)if(xx*xx/(rx*rx)+yy*yy/(ry*ry)<=1)put(x+xx,y+yy,c);}
function star(x,y,c){put(x,y,pale);put(x-1,y,c);put(x+1,y,c);put(x,y-1,c);put(x,y+1,c);}
function staffPixel(x,y){
  // Costura medida sobre cada tramo del contorno original. Incluye las sombras
  // del aro y el extremo del palo; deja intactos cabello, oreja y borde del manto.
  // El tramo oculto por la mano se reconstruye, no se lleva la mano con el arma.
  var edge=y<18?28:y<20?29:y<23?30:y<27?31:y<29?34:y<31?33:y<34?32:y<37?31:y<41?30:y<46?33:y<51?28:26;
  return x>=edge;
}
function originalPixel(x,y){
  if(x<0||x>=50||y<0||y>=55)return color(0,0,0,0);
  var i=(y*50+x)*4;return color(original[i],original[i+1],original[i+2],original[i+3]);
}
function point(x,y,cfg,part){var p=part||{},r=(p.a||0)*Math.PI/180,px=p.px||0,py=p.py||0;var u=px+(x-px)*Math.cos(r)-(y-py)*Math.sin(r)+(p.dx||0),v=py+(x-px)*Math.sin(r)+(y-py)*Math.cos(r)+(p.dy||0);var b=(cfg.lean||0)*Math.PI/180;return [cfg.x+19+(u-19)*Math.cos(b)-(v-54)*Math.sin(b),cfg.y+54+(u-19)*Math.sin(b)+(v-54)*Math.cos(b)];}
function drawStaff(cfg,p){p=p||{};var a=(p.a||0)*Math.PI/180,b=(cfg.lean||0)*Math.PI/180,px=p.px||0,py=p.py||0;for(var yy=0;yy<H;yy++)for(var xx=0;xx<W;xx++){
  var u=xx-cfg.x-19,v=yy-cfg.y-54;
  var qx=19+u*Math.cos(b)+v*Math.sin(b)-(p.dx||0),qy=54-u*Math.sin(b)+v*Math.cos(b)-(p.dy||0);
  var sx=Math.round(px+(qx-px)*Math.cos(a)+(qy-py)*Math.sin(a)),sy=Math.round(py-(qx-px)*Math.sin(a)+(qy-py)*Math.cos(a));
  if(!staffPixel(sx,sy))continue;
  var pixel=originalPixel(sx,sy);if(pc.rgbaA(pixel))put(xx,yy,pixel);
}}
function deform(x,y,cfg){
  // Campo continuo: cabeza y coletas comparten sus píxeles de unión. No se
  // separan ni giran rectángulos con contornos transparentes entre las piezas.
  var weight=Math.max(0,Math.min(1,(44-y)/9)),angle=(cfg.head||0)*Math.PI/180;
  var dx=-(y-36)*angle*weight,dy=(x-19)*angle*weight+(cfg.headY||0)*weight;
  var tail=Math.max(0,Math.min(1,(y-29)/22));
  var side=Math.max(0,Math.min(1,(10-x)/4))-Math.max(0,Math.min(1,(x-24)/5));
  dx+=(cfg.hair||0)*.22*tail*side;
  return [x+dx,y+dy];
}
function drawBody(cfg){
  var b=(cfg.lean||0)*Math.PI/180;
  for(var yy=0;yy<H;yy++)for(var xx=0;xx<W;xx++){
    var u=xx-cfg.x-19,v=yy-cfg.y-54;
    var tx=19+u*Math.cos(b)+v*Math.sin(b),ty=54-u*Math.sin(b)+v*Math.cos(b),sx=tx,sy=ty;
    // Muestreo inverso de la figura completa: no quedan huecos por redondear
    // píxeles hacia adelante al inclinarse o mover suavemente el cabello.
    for(var n=0;n<4;n++){var warped=deform(sx,sy,cfg);sx+=tx-warped[0];sy+=ty-warped[1];}
    sx=Math.round(sx);sy=Math.round(sy);
    if(staffPixel(sx,sy)||(sx>=28&&sx<=32&&sy>=41&&sy<=45))continue;
    var pixel;
    if(cfg.left&&sx>=8&&sx<=13&&sy>=43&&sy<=49){
      pixel=sx>=12?originalPixel(15,sy):color(0,0,0,0);
    }else pixel=originalPixel(sx,sy);
    if(pc.rgbaA(pixel))put(xx,yy,pixel);
  }
}
function sleeve(cfg,shoulder,elbow,wrist,open){
  var sx=shoulder[0],sy=shoulder[1],dx=wrist[0]-sx,dy=wrist[1]-sy,length=Math.sqrt(dx*dx+dy*dy),dir=sx<19?-1:1;
  if(length<.01){dx=dir;dy=1;length=Math.sqrt(2);}
  var distance=Math.max(.6,Math.min(8.1,length)),ux=dx/length,uy=dy/length;
  var hx=sx+ux*distance,hy=sy+uy*distance,along=(16-20.25+distance*distance)/(2*distance);
  var across=Math.sqrt(Math.max(0,16-along*along));
  var e1=[sx+ux*along-uy*across,sy+uy*along+ux*across],e2=[sx+ux*along+uy*across,sy+uy*along-ux*across];
  var score1=(e1[0]-sx)*dir*.65+e1[1]-sy,score2=(e2[0]-sx)*dir*.65+e2[1]-sy;
  var e=score1>score2?e1:e2,ex=e[0],ey=e[1];
  var u=[ex-sx,ey-sy],v=[hx-ex,hy-ey],ul=Math.max(.1,Math.sqrt(u[0]*u[0]+u[1]*u[1])),vl=Math.max(.1,Math.sqrt(v[0]*v[0]+v[1]*v[1]));
  var n1=[-u[1]/ul,u[0]/ul],n2=[-v[1]/vl,v[0]/vl],nx=n1[0]+n2[0],ny=n1[1]+n2[1],nl=Math.max(.1,Math.sqrt(nx*nx+ny*ny));nx/=nl;ny/=nl;
  function fabric(r0,r1,r2,c){
    var m=Math.min(r1*1.25,r1/Math.max(.5,nx*n1[0]+ny*n1[1]));
    var pts=[[sx+n1[0]*r0,sy+n1[1]*r0],[ex+nx*m,ey+ny*m],[hx+n2[0]*r2,hy+n2[1]*r2],
      [hx-n2[0]*r2,hy-n2[1]*r2],[ex-nx*m,ey-ny*m],[sx-n1[0]*r0,sy-n1[1]*r0]].map(function(p){return point(p[0],p[1],cfg);});
    poly(pts,c);for(var i=0;i<pts.length;i++){var a=pts[i],b=pts[(i+1)%pts.length];line(a[0],a[1],b[0],b[1],c);}
  }
  fabric(1.6,1.5,1.2,ink);fabric(.7,.6,.4,originalPixel(12,43));
  var cuff=point(hx-v[0]/vl*1.7,hy-v[1]/vl*1.7,cfg);put(cuff[0],cuff[1],gold);
  // La pieza clara del hombro procede del dibujo aprobado, sin una rótula nueva.
  for(var y=-2;y<=0;y++)for(var x=-1;x<=1;x++){
    var pix=originalPixel(sx+x,sy+y);if(pc.rgbaA(pix)){var p=point(sx+x,sy+y,cfg);put(p[0],p[1],pix);}
  }
  var w=point(hx,hy,cfg),skin=color(250,196,169),shade=color(216,143,140);
  put(w[0],w[1],skin);put(w[0]+dir,w[1],shade);put(w[0],w[1]-1,skin);
  if(open){put(w[0],w[1]-2,skin);put(w[0]+dir,w[1]-1,skin);}
  return w;
}
function actor(cfg){
  var parts={staff:{px:32,py:42,a:cfg.staff||0,dy:cfg.lift||0}};
  drawBody(cfg);
  if(cfg.showStaff!==false){
    drawStaff(cfg,parts.staff);
    var rodTop=point(31,40,cfg,parts.staff),rodBottom=point(29,46,cfg,parts.staff);
    line(rodTop[0],rodTop[1],rodBottom[0],rodBottom[1],ink);
    line(rodTop[0]+1,rodTop[1],rodBottom[0]+1,rodBottom[1],wood);
    var grip=point(29,42,{x:0,y:0},parts.staff);
    sleeve(cfg,[25,40],[27,41+(cfg.lift||0)*.5],grip,false);
  }else{
    var raised=Math.max(0,Math.min(1,-(cfg.right||0)/45));
    sleeve(cfg,[25,40],[28,42],cfg.book?[31,45]:[29,43-raised*9],raised>.6);
  }
  if(cfg.left){
    var t=Math.min(1,Math.max(0,cfg.left)/92);
    var hand=[11-3*t-Math.max(0,cfg.left-92)/30,47-12*t];
    sleeve(cfg,[12,41],[10,42],hand,t>.6);
  }
  return parts;
}
function ground(){ellipse(56,85,38,4,color(45,41,61,22));line(19,86,92,86,color(119,133,122,80));line(24,85,26,83,color(132,150,134,150));line(87,85,89,82,color(132,150,134,150));}
function book(x,y,flip){
  poly([[x-12,y-4],[x,y-2],[x+11,y-5],[x+13,y+5],[x,y+8],[x-13,y+5]],ink);
  poly([[x-11,y-3],[x,y-1],[x+10,y-4],[x+11,y+4],[x,y+6],[x-11,y+4]],page);
  line(x,y-1,x,y+6,paperShadow);line(x-9,y,x-3,y+1,paperShadow);line(x-9,y+2,x-3,y+3,paperShadow);line(x+3,y,x+8,y-1,paperShadow);
  if(flip){var edge=x+Math.round(11*Math.cos(flip*Math.PI));poly([[x,y-1],[edge,y-7*Math.sin(flip*Math.PI)-3],[edge,y+3],[x,y+6]],color(255,247,215));line(x,y-1,edge,y-7*Math.sin(flip*Math.PI)-3,paperShadow);}
  line(x-11,y+5,x,y+7,leather);line(x,y+7,x+12,y+4,leather);
}
function chest(x,y,open){
  // A constructed prop, not a borrowed illustration; lid rotation has a readable hinge.
  var h=Math.round(open*17);
  rect(x-15,y-13,30,16,ink);rect(x-13,y-11,26,12,wood);rect(x-10,y-10,20,10,color(136,85,68));
  rect(x-15,y-12,3,14,gold);rect(x+12,y-12,3,14,gold);line(x-12,y-3,x+11,y-3,color(78,48,54));
  if(h>1){poly([[x-13,y-13],[x+14,y-13],[x+14,y-13-h],[x-11,y-15-h]],ink);poly([[x-10,y-14],[x+11,y-14],[x+11,y-12-h],[x-9,y-13-h]],color(59,38,53));
    for(var t=-9;t<12;t+=5){poly([[x+t,y-12-h],[x+t+3,y-12-h],[x+t+1,y-7-h]],page);poly([[x+t,y-13],[x+t+3,y-13],[x+t+1,y-17]],page);}
    if(open>.6){ellipse(x+1,y-14,5,2,color(197,108,132));line(x-4,y-14,x+6,y-14,color(230,139,151));}
  }
  poly([[x-15,y-13-h],[x+15,y-13-h],[x+12,y-19-h],[x-12,y-19-h]],ink);
  poly([[x-13,y-14-h],[x+13,y-14-h],[x+10,y-18-h],[x-10,y-18-h]],color(141,91,69));
  line(x-12,y-14-h,x+12,y-14-h,goldLight);line(x-8,y-17-h,x+8,y-17-h,gold);
  rect(x-2,y-13-h,5,5,goldLight);rect(x,y-11-h,1,2,ink);
}
function rune(cx,cy,r,phase){
  for(var n=0;n<72;n++){var a=n*Math.PI/36;put(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.48,blue);}
  for(var p=0;p<6;p++){var a=p*Math.PI/3+phase,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.48;line(x-1,y-2,x+1,y+2,pale);line(x-2,y+1,x+2,y-1,blue);}
}
var ids=['tranquila','mimico','magia'];
ids.forEach(function(id){for(var f=0;f<24;f++){
  im.putImageData(new Uint8Array(clear));ground();
  if(id==='tranquila'){
    var wave=[0,0,0,0,0,0,0,0,0,15,42,82,112,102,116,102,112,82,40,12,0,0,0,0][f];
    var nod=[4,4,5,5,5,4,3,1,0,-2,-3,-3,-2,-2,-2,-2,-2,-1,0,1,3,4,4,4][f];
    var hair=[0,0,0,1,1,1,0,0,-1,-2,-3,-4,-3,-1,1,2,1,0,-1,-2,-1,0,0,0][f];
    var cfg={x:36,y:29,head:nod,left:wave,headY:f<7?1:0,hair:hair,showStaff:false,book:true};
    actor(cfg);book(57,75, f>=2&&f<=6?(f-1)/6:0);
    // The right palm supports the book; the left arm performs the greeting.
    put(67,74,color(250,196,169));put(68,74,color(216,143,140));
  }
  if(id==='mimico'){
    var bend=[0,0,2,4,6,9,12,15,17,17,15,6,-10,-16,-12,-8,-4,-2,0,0,0,0,0,0][f];
    var step=[0,0,1,2,3,4,5,6,7,7,7,5,2,-1,-2,-2,-1,0,0,0,0,0,0,0][f];
    var jaw=[0,0,0,0,0,0,0,.1,.2,.25,.5,1,.85,.3,0,.15,0,0,0,0,0,0,0,0][f];
    var recoil=f>=11&&f<=17;
    actor({x:20+step,y:29,lean:bend,head:f<11?2:-3,left:recoil?105:0,right:recoil?-45:-10,hair:recoil?(-bend*.6):bend*.15,showStaff:false});
    chest(79,83,jaw);
    if(f>=12&&f<=14){line(32,32,30,26,gold);put(29,23,goldLight);line(38,29,39,23,gold);}
  }
  if(id==='magia'){
    var a=[0,0,4,9,15,19,16,8,-2,-12,-20,-27,-30,-29,-28,-26,-20,-12,-4,1,2,1,0,0][f];
    var lift=[0,0,0,0,1,1,0,-1,-3,-5,-7,-8,-8,-8,-7,-6,-4,-2,0,0,0,0,0,0][f];
    var hairs=[0,0,0,1,2,3,3,2,0,-2,-4,-5,-6,-5,-4,-2,0,2,3,2,1,0,0,0][f];
    if(f>=7&&f<=19)rune(55,82,14+Math.min(f-7,6),f/17);
    var cfg={x:36,y:29,staff:a,lift:lift,right:-a*.3,head:f<8?2:-2,hair:hairs[f],left:f>=8&&f<=16?20:0};
    var parts=actor(cfg),focus=point(42,10,cfg,parts.staff);
    if(f>=6&&f<=19){
      var t=(f-6)/13;
      // Curved release from the staff, with a delayed tail that settles after the arm.
      for(var k=0;k<5;k++){var u=t-k*.08;if(u<0||u>1)continue;var x=focus[0]+35*u,y=focus[1]-18*Math.sin(u*Math.PI)+20*u;star(x,y,k===0?pale:blue);}
      if(f>=10&&f<=14){var rr=f===12?4:2;ellipse(focus[0],focus[1],rr,rr,color(171,224,210,200));star(focus[0],focus[1],goldLight);}
    }
  }
  sp.commit();sp.saveAs(work+'/'+id+'-'+('0'+f).slice(-2)+'.png');
}console.log('DEMO_DIBUJADA '+id+' 24');});
output.close();
