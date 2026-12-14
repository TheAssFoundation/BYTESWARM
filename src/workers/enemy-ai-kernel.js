'use strict';
// Shared pure steering kernel. No DOM, audio, combat mutation, or randomness.
globalThis.bsEnemyAiKernel178=function(data,count,px,py,pvx,pvy,clock){
 for(let i=0;i<count;i++){
  const o=i*10,ex=data[o],ey=data[o+1],kind=data[o+2],wiggle=data[o+3],side=data[o+4],rangedSide=data[o+5];
  const dx=px-ex,dy=py-ey,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d;
  let extraX=0,extraY=0;
  if(kind===0){const weave=Math.sin(clock*2.2+wiggle)*.16;extraX=-ny*weave;extraY=nx*weave}
  if(kind===1){const lx=px+pvx*.18-ex,ly=py+pvy*.18-ey,q=Math.hypot(lx,ly)||1,lateral=.34*side*(.65+.35*Math.sin(clock*4+wiggle));extraX=-ly/q*lateral;extraY=lx/q*lateral}
  const rx=-ny*rangedSide-nx*.38,ry=nx*rangedSide-ny*.38,rq=Math.hypot(rx,ry)||1;
  data[o]=nx;data[o+1]=ny;data[o+2]=d;data[o+3]=extraX;data[o+4]=extraY;data[o+5]=rx/rq;data[o+6]=ry/rq;
 }
 return data
};
