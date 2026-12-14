'use strict';
// Byte Swarm 0.9.283 consolidated bundle.
// Active source owner: src/modules/bundle-00-core-engine.js.
// Original file boundaries are retained only as comments for diagnostics/history.


// ============================================================================
// MERGED FROM: src/modules/00-native-webgl2-context.js
// ============================================================================
// 0.9.124 native-resolution WebGL2 composition context. Screen blending uses
// alpha-correct premultiplied source color so translucent sun/weather rays brighten instead of darken.
// Canvas2D game composition is retired: gameplay art is sampled directly from source
// images into a native-resolution GPU framebuffer, while logical gameplay coordinates
// remain 480x270. The existing high-resolution text overlay remains a separate UI plane.

window.ByteSwarmNativeGpu2D={
 create(canvas,logicalW=480,logicalH=270){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw new Error('WebGL2 native renderer unavailable');
  const maxRenderScale=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))>=Math.max(logicalW,logicalH)*8?8:4;
  const cssColorCache=new Map(),texCache=new WeakMap(),COLOR_CACHE_LIMIT=2048;
  const counters={drawCalls:0,vertices:0,textureUploads:0,totalTextureUploads:0,textureBinds:0,samplerBinds:0,materialUpdates:0};
  // Eight texture slots preserve painter order while batching interleaved atlases.
  // The final attributes select a texture and (optionally) a shader radial ramp.
  const MAX_VERTS=24576,STRIDE=11,TEXTURE_SLOTS=8,verts=new Float32Array(MAX_VERTS*STRIDE);
  const batchTextures=[],gradientTextures=new Map();
  const boundTextures=Array(8).fill(null),boundSamplers=Array(8).fill(null),filterCache=new Map(),FILTER_CACHE_LIMIT=64;
  let quadBound=false,boundBlend=null,appliedFilter=null,appliedMask=null,appliedScreen=null;
  let batchSlot=0,vertexRadial=0,vertexInner=0;
  let vcount=0,batchTex=null,batchBlend='source-over',batchFilter='none',batchMask=false,frameId=0,renderScale=4,renderW=logicalW*4,renderH=logicalH*4;
  let sceneTex=null,sceneFbo=null,whiteTex=null;

  function shader(type,src){const s=gl.createShader(type);if(!s)throw new Error('GPU shader allocation failed');gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const m=gl.getShaderInfoLog(s)||'GPU shader compile failed';gl.deleteShader(s);throw new Error(m)}return s}
  function program(vs,fs){const p=gl.createProgram();if(!p)throw new Error('GPU program allocation failed');const a=shader(gl.VERTEX_SHADER,vs),b=shader(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);gl.deleteShader(a);gl.deleteShader(b);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'GPU program link failed');return p}
  const quadProgram=program(`#version 300 es
  precision highp float;layout(location=0)in vec2 aPos;layout(location=1)in vec2 aUv;layout(location=2)in vec4 aColor;layout(location=3)in vec3 aMaterial;uniform vec2 uLogical;out vec2 vUv;out vec2 vPosition224;out vec4 vColor;flat out vec3 vMaterial;void main(){vec2 p=vec2(aPos.x/uLogical.x*2.0-1.0,1.0-aPos.y/uLogical.y*2.0);gl_Position=vec4(p,0.0,1.0);vUv=aUv;vPosition224=aPos;vColor=aColor;vMaterial=aMaterial;}`,
  `#version 300 es
  precision highp float;uniform sampler2D uTex[8];uniform float uBrightness;uniform float uSaturation;uniform int uMask;uniform int uScreenBlend;uniform vec3 uDither224;in vec2 vPosition224;in vec2 vUv;in vec4 vColor;flat in vec3 vMaterial;out vec4 outColor;
  // Constant sampler indices are required by WebGL2, including Safari's compiler.
  vec4 sampleSlot(vec2 uv){int i=int(vMaterial.x);if(i==0)return texture(uTex[0],uv);if(i==1)return texture(uTex[1],uv);if(i==2)return texture(uTex[2],uv);if(i==3)return texture(uTex[3],uv);if(i==4)return texture(uTex[4],uv);if(i==5)return texture(uTex[5],uv);if(i==6)return texture(uTex[6],uv);return texture(uTex[7],uv);}
  void main(){
   if(uDither224.z>0.0){
    float distance224=length(vPosition224-uDither224.xy)/uDither224.z;
    if(distance224<1.0){
     const float bayer224[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
     ivec2 cell224=ivec2(mod(floor(vPosition224),4.));
     float coverage224=smoothstep(.55,1.,distance224);
     if((bayer224[cell224.y*4+cell224.x]+.5)/16.>coverage224)discard;
    }
   }
   vec2 uv=vUv;if(vMaterial.y>0.5){float t=clamp((length(uv)-vMaterial.z)/max(.00001,1.0-vMaterial.z),0.0,1.0);uv=vec2((t*255.0+.5)/256.0,.5);}vec4 s=sampleSlot(uv);float a=s.a*vColor.a;if(a<=0.001)discard;vec3 rgb;if(uMask==1){rgb=vColor.rgb;}else{float l=dot(s.rgb,vec3(.2126,.7152,.0722));rgb=mix(vec3(l),s.rgb,uSaturation)*uBrightness*vColor.rgb;}if(uScreenBlend==1)rgb*=a;outColor=vec4(rgb,a);}`);
  const vao=gl.createVertexArray(),vbo=gl.createBuffer();if(!vao||!vbo)throw new Error('GPU batch buffer allocation failed');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,verts.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,STRIDE*4,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,STRIDE*4,8);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,STRIDE*4,16);
  gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,3,gl.FLOAT,false,STRIDE*4,32);
  const uLogical=gl.getUniformLocation(quadProgram,'uLogical'),uTex=gl.getUniformLocation(quadProgram,'uTex[0]'),uBrightness=gl.getUniformLocation(quadProgram,'uBrightness'),uSaturation=gl.getUniformLocation(quadProgram,'uSaturation'),uMask=gl.getUniformLocation(quadProgram,'uMask'),uScreenBlend=gl.getUniformLocation(quadProgram,'uScreenBlend');
  const uDither224=gl.getUniformLocation(quadProgram,'uDither224');
  function withDitherCircle224(cx,cy,r,draw){
   flush();gl.useProgram(quadProgram);gl.uniform3f(uDither224,cx,cy,r);
   try{return draw()}finally{flush();gl.useProgram(quadProgram);gl.uniform3f(uDither224,0,0,0)}
  }
  const textureUnits=new Int32Array([0,1,2,3,4,5,6,7]);
  // These uniforms belong to the quad program and never change, even when the presenter runs.
  gl.useProgram(quadProgram);gl.uniform2f(uLogical,logicalW,logicalH);gl.uniform1iv(uTex,textureUnits);
  const nearestSampler=gl.createSampler(),linearSampler=gl.createSampler();for(const [s,f] of [[nearestSampler,gl.NEAREST],[linearSampler,gl.LINEAR]]){gl.samplerParameteri(s,gl.TEXTURE_MIN_FILTER,f);gl.samplerParameteri(s,gl.TEXTURE_MAG_FILTER,f);gl.samplerParameteri(s,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.samplerParameteri(s,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
  function makeTex(w,h,data=null){const t=gl.createTexture();if(!t)throw new Error('GPU texture allocation failed');gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);boundTextures[0]=t;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);return t}
  whiteTex=makeTex(1,1,new Uint8Array([255,255,255,255]));
  function allocTargets(){flush();canvas.width=renderW;canvas.height=renderH;if(sceneTex)gl.deleteTexture(sceneTex);if(sceneFbo)gl.deleteFramebuffer(sceneFbo);sceneTex=makeTex(renderW,renderH);sceneFbo=gl.createFramebuffer();if(!sceneFbo)throw new Error('GPU framebuffer allocation failed');gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sceneTex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('GPU framebuffer incomplete');gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  allocTargets();

  function parseColor(v){if(v&&v.__bsGradient)return v;const key=String(v||'#000');let q=cssColorCache.get(key);if(q)return q.slice();let s=key.trim().toLowerCase(),r=0,g=0,b=0,a=1,m;if(s==='transparent'){a=0}else if(s[0]==='#'){let h=s.slice(1);if(h.length===3||h.length===4)h=h.split('').map(ch=>ch+ch).join('');if(h.length===6||h.length===8){r=parseInt(h.slice(0,2),16)/255;g=parseInt(h.slice(2,4),16)/255;b=parseInt(h.slice(4,6),16)/255;if(h.length===8)a=parseInt(h.slice(6,8),16)/255}}else if((m=s.match(/^rgba?\(([^)]+)\)$/))){let p=m[1].split(',').map(z=>z.trim());const ch=z=>z.endsWith('%')?parseFloat(z)/100:parseFloat(z)/255;r=ch(p[0]);g=ch(p[1]);b=ch(p[2]);if(p[3]!=null)a=parseFloat(p[3])}else if(s==='white'){r=g=b=1}else if(s==='black'){r=g=b=0}else{r=g=b=1}q=[r,g,b,a];if(cssColorCache.size>=COLOR_CACHE_LIMIT)cssColorCache.delete(cssColorCache.keys().next().value);cssColorCache.set(key,q);return q.slice()}
  function mulAlpha(c,a){return[c[0],c[1],c[2],c[3]*a]}
  function filterParams(s){s=String(s||'none');let cached=filterCache.get(s);if(cached)return cached;let br=1,sa=1,m=s.match(/brightness\(([-\d.]+)%\)/);if(m)br=Math.max(0,+m[1]/100);m=s.match(/saturate\(([-\d.]+)%\)/);if(m)sa=Math.max(0,+m[1]/100);cached=[br,sa];if(filterCache.size>=FILTER_CACHE_LIMIT)filterCache.delete(filterCache.keys().next().value);filterCache.set(s,cached);return cached}
  function blend(mode){gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);if(mode==='lighter'){gl.blendFunc(gl.SRC_ALPHA,gl.ONE)}else if(mode==='screen'){gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}else{gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}}
  function flush(){
   if(!vcount)return;
   if(!quadBound){gl.useProgram(quadProgram);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);quadBound=true}
   gl.bufferSubData(gl.ARRAY_BUFFER,0,verts.subarray(0,vcount*STRIDE));
   if(appliedFilter!==batchFilter){const fp=filterParams(batchFilter);gl.uniform1f(uBrightness,fp[0]);gl.uniform1f(uSaturation,fp[1]);appliedFilter=batchFilter;counters.materialUpdates++}
   if(appliedMask!==batchMask){gl.uniform1i(uMask,batchMask?1:0);appliedMask=batchMask;counters.materialUpdates++}
   const screenBlend=batchBlend==='screen';if(appliedScreen!==screenBlend){gl.uniform1i(uScreenBlend,screenBlend?1:0);appliedScreen=screenBlend;counters.materialUpdates++}
   if(boundBlend!==batchBlend){blend(batchBlend);boundBlend=batchBlend}
   const sampler=st.imageSmoothingEnabled!==false?linearSampler:nearestSampler;
   for(let i=0;i<TEXTURE_SLOTS;i++){const tex=batchTextures[i]||whiteTex;if(boundTextures[i]!==tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);boundTextures[i]=tex;counters.textureBinds++}if(boundSamplers[i]!==sampler){gl.bindSampler(i,sampler);boundSamplers[i]=sampler;counters.samplerBinds++}}
   gl.drawArrays(gl.TRIANGLES,0,vcount);counters.drawCalls++;counters.vertices+=vcount;vcount=0;batchTextures.length=0;
   gl.activeTexture(gl.TEXTURE0);
  }
  function ensureBatch(tex,mode,filter,mask){
   tex=tex||whiteTex;filter=filter||'none';
   if(vcount&&(mode!==batchBlend||filter!==batchFilter||!!mask!==batchMask||vcount>MAX_VERTS-6))flush();
   let slot=batchTextures.indexOf(tex);if(slot<0){if(batchTextures.length===TEXTURE_SLOTS)flush();slot=batchTextures.length;batchTextures.push(tex)}
   batchSlot=slot;batchTex=tex;batchBlend=mode;batchFilter=filter;batchMask=!!mask;
  }
  function pushVertex(px,py,u,v,c){
   // Only flush on a triangle boundary, then restore the material slot for continuation.
   if(vcount>=MAX_VERTS){flush();batchSlot=0;batchTextures.push(batchTex||whiteTex)}
   let o=vcount*STRIDE;verts[o]=px;verts[o+1]=py;verts[o+2]=u;verts[o+3]=v;verts[o+4]=c[0];verts[o+5]=c[1];verts[o+6]=c[2];verts[o+7]=c[3];verts[o+8]=batchSlot;verts[o+9]=vertexRadial;verts[o+10]=vertexInner;vcount++;
  }
  function quad(tex,p,corners,uv,c,mode,filter,mask=false){ensureBatch(tex,mode,filter,mask);const [a,b,d,e]=corners,[u0,v0,u1,v1]=uv;pushVertex(a[0],a[1],u0,v0,c);pushVertex(b[0],b[1],u1,v0,c);pushVertex(d[0],d[1],u0,v1,c);pushVertex(d[0],d[1],u0,v1,c);pushVertex(b[0],b[1],u1,v0,c);pushVertex(e[0],e[1],u1,v1,c)}
  function matPoint(m,x,y){return[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]}
  function rectCorners(m,x,y,w,h){return[matPoint(m,x,y),matPoint(m,x+w,y),matPoint(m,x,y+h),matPoint(m,x+w,y+h)]}
  function textureFor(src){if(src===canvas)throw new Error('Gameplay-canvas self-sampling is retired; use a WebGL presenter effect');let rec=texCache.get(src),w=src?.naturalWidth||src?.videoWidth||src?.width||0,h=src?.naturalHeight||src?.videoHeight||src?.height||0;if(!(w>0&&h>0))return null;let sig=src.currentSrc||src.src||`${w}x${h}`;if(!rec){const tex=gl.createTexture();if(!tex)throw new Error('GPU source texture allocation failed');rec={tex,w:0,h:0,sig:''};texCache.set(src,rec)}if(rec.w!==w||rec.h!==h||rec.sig!==sig){flush();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rec.tex);boundTextures[0]=rec.tex;gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);counters.textureUploads++;counters.totalTextureUploads++;rec.w=w;rec.h=h;rec.sig=sig}return rec}
  function gradient(kind,args){return{__bsGradient:true,kind,args:[...args],stops:[],addColorStop(t,c){this.stops.push([Math.max(0,Math.min(1,+t)),parseColor(c)]);this.stops.sort((a,b)=>a[0]-b[0])}}}
  function gradColor(g,x,y){if(!g.stops.length)return[0,0,0,0];let t=0;if(g.kind==='linear'){let[x0,y0,x1,y1]=g.args,dx=x1-x0,dy=y1-y0,d=dx*dx+dy*dy;t=d?((x-x0)*dx+(y-y0)*dy)/d:0}else{let[,,r0,x1,y1,r1]=g.args,dx=x-x1,dy=y-y1,d=Math.hypot(dx,dy);t=(d-r0)/Math.max(.001,r1-r0)}t=Math.max(0,Math.min(1,t));let a=g.stops[0],b=g.stops[g.stops.length-1];for(let i=1;i<g.stops.length;i++)if(t<=g.stops[i][0]){a=g.stops[i-1];b=g.stops[i];break}let q=(t-a[0])/Math.max(.00001,b[0]-a[0]),out=[0,0,0,0];for(let i=0;i<4;i++)out[i]=a[1][i]+(b[1][i]-a[1][i])*q;return out}
  function emitSolidQuad(corners,cols,mode='source-over'){ensureBatch(whiteTex,mode,'none',false);const [a,b,d,e]=corners;function pv(p,c,u,v){pushVertex(p[0],p[1],u,v,c)}pv(a,cols[0],0,0);pv(b,cols[1],1,0);pv(d,cols[2],0,1);pv(d,cols[2],0,1);pv(b,cols[1],1,0);pv(e,cols[3],1,1)}
  function radialRamp(g){
   const key=JSON.stringify(g.stops);let tex=gradientTextures.get(key);if(tex){gradientTextures.delete(key);gradientTextures.set(key,tex);return tex}
   flush();if(gradientTextures.size>=128){const oldest=gradientTextures.keys().next().value;gl.deleteTexture(gradientTextures.get(oldest));gradientTextures.delete(oldest)}
   const data=new Uint8Array(256*4),ramp={kind:'linear',args:[0,0,1,0],stops:g.stops};
   for(let i=0;i<256;i++){const col=gradColor(ramp,i/255,0);for(let ch=0;ch<4;ch++)data[i*4+ch]=Math.round(Math.max(0,Math.min(1,col[ch]))*255)}
   tex=makeTex(256,1,data);gradientTextures.set(key,tex);counters.textureUploads++;counters.totalTextureUploads++;return tex;
  }
  function fillGradientRect(g,x,y,w,h){
   // All authored radial glows use concentric circles. Compute distance per fragment,
   // with a reusable color ramp: six vertices instead of 384, no per-frame pixel upload.
   if(g.kind==='radial'&&g.args[0]===g.args[3]&&g.args[1]===g.args[4]&&g.args[5]>g.args[2]){
    const [cx,cy,r0,,,r1]=g.args,tex=radialRamp(g);vertexRadial=1;vertexInner=r0/r1;
    quad(tex,null,rectCorners(state().m,x,y,w,h),[(x-cx)/r1,(y-cy)/r1,(x+w-cx)/r1,(y+h-cy)/r1],[1,1,1,state().globalAlpha],state().globalCompositeOperation,'none');
    vertexRadial=vertexInner=0;return;
   }
   const m=state().m,steps=g.kind==='radial'?8:1;for(let iy=0;iy<steps;iy++)for(let ix=0;ix<steps;ix++){let x0=x+w*ix/steps,x1=x+w*(ix+1)/steps,y0=y+h*iy/steps,y1=y+h*(iy+1)/steps,corners=rectCorners(m,x0,y0,x1-x0,y1-y0),cols=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(p=>mulAlpha(gradColor(g,p[0],p[1]),state().globalAlpha));emitSolidQuad(corners,cols,state().globalCompositeOperation)}
  }
  function lineQuad(p0,p1,width,color){let dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy);if(l<.0001)return;let nx=-dy/l*width*.5,ny=dx/l*width*.5,c=[color,color,color,color];emitSolidQuad([[p0[0]+nx,p0[1]+ny],[p1[0]+nx,p1[1]+ny],[p0[0]-nx,p0[1]-ny],[p1[0]-nx,p1[1]-ny]],c,state().globalCompositeOperation)}
  function fillPoly(points,style){if(points.length<3)return;let cols=points.map(p=>mulAlpha(style?.__bsGradient?gradColor(style,p[0],p[1]):parseColor(style),state().globalAlpha));ensureBatch(whiteTex,state().globalCompositeOperation,'none',false);for(let i=1;i<points.length-1;i++){for(const j of [0,i,i+1])pushVertex(points[j][0],points[j][1],0,0,cols[j])}}

  const stack=[];let st;
  function defaultState(){return{m:{a:1,b:0,c:0,d:1,e:0,f:0},globalAlpha:1,globalCompositeOperation:'source-over',fillStyle:'#000',strokeStyle:'#000',lineWidth:1,lineCap:'butt',lineJoin:'miter',shadowColor:'rgba(0,0,0,0)',shadowBlur:0,filter:'none',imageSmoothingEnabled:true,clip:null}}
  st=defaultState();function state(){return st}
  let paths=[],sub=null,userLast=null;
  function setScissor(r){flush();if(!r){gl.disable(gl.SCISSOR_TEST);return}let sx=Math.floor(r.x/logicalW*renderW),sw=Math.ceil(r.w/logicalW*renderW),sy=Math.floor((logicalH-r.y-r.h)/logicalH*renderH),sh=Math.ceil(r.h/logicalH*renderH);gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.max(0,sx),Math.max(0,sy),Math.max(0,Math.min(renderW-sx,sw)),Math.max(0,Math.min(renderH-sy,sh)))}
  function applyClip(){setScissor(st.clip)}
  function pathBounds(){let all=paths.flat();if(!all.length)return null;let xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);return{x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}}

  const ctx={
   canvas,get imageSmoothingEnabled(){return st.imageSmoothingEnabled},set imageSmoothingEnabled(v){let nv=!!v;if(st.imageSmoothingEnabled!==nv){flush();st.imageSmoothingEnabled=nv}},
   get fillStyle(){return st.fillStyle},set fillStyle(v){st.fillStyle=v},get strokeStyle(){return st.strokeStyle},set strokeStyle(v){st.strokeStyle=v},get globalAlpha(){return st.globalAlpha},set globalAlpha(v){st.globalAlpha=Number.isFinite(+v)?+v:1},get globalCompositeOperation(){return st.globalCompositeOperation},set globalCompositeOperation(v){st.globalCompositeOperation=v||'source-over'},get lineWidth(){return st.lineWidth},set lineWidth(v){st.lineWidth=Math.max(.01,+v||1)},get lineCap(){return st.lineCap},set lineCap(v){st.lineCap=v},get lineJoin(){return st.lineJoin},set lineJoin(v){st.lineJoin=v},get shadowColor(){return st.shadowColor},set shadowColor(v){st.shadowColor=v},get shadowBlur(){return st.shadowBlur},set shadowBlur(v){st.shadowBlur=Math.max(0,+v||0)},get filter(){return st.filter},set filter(v){st.filter=v||'none'},
   save(){stack.push({m:{...st.m},globalAlpha:st.globalAlpha,globalCompositeOperation:st.globalCompositeOperation,fillStyle:st.fillStyle,strokeStyle:st.strokeStyle,lineWidth:st.lineWidth,lineCap:st.lineCap,lineJoin:st.lineJoin,shadowColor:st.shadowColor,shadowBlur:st.shadowBlur,filter:st.filter,imageSmoothingEnabled:st.imageSmoothingEnabled,clip:st.clip?{...st.clip}:null})},
   restore(){if(!stack.length)return;const next=stack.pop(),a=st.clip,b=next.clip,clipChanged=!!a!==!!b||(a&&b&&(a.x!==b.x||a.y!==b.y||a.w!==b.w||a.h!==b.h));if(clipChanged||st.imageSmoothingEnabled!==next.imageSmoothingEnabled)flush();st=next;if(clipChanged)applyClip()},
   translate(tx,ty){let m=st.m;m.e+=m.a*tx+m.c*ty;m.f+=m.b*tx+m.d*ty},scale(sx,sy){let m=st.m;m.a*=sx;m.b*=sx;m.c*=sy;m.d*=sy},rotate(a){let m=st.m,cs=Math.cos(a),sn=Math.sin(a),aa=m.a*cs+m.c*sn,bb=m.b*cs+m.d*sn,cc=m.c*cs-m.a*sn,dd=m.d*cs-m.b*sn;m.a=aa;m.b=bb;m.c=cc;m.d=dd},
   transform(a,b,c,d,e,f){let m=st.m,aa=m.a*a+m.c*b,bb=m.b*a+m.d*b,cc=m.a*c+m.c*d,dd=m.b*c+m.d*d,ee=m.a*e+m.c*f+m.e,ff=m.b*e+m.d*f+m.f;Object.assign(m,{a:aa,b:bb,c:cc,d:dd,e:ee,f:ff})},setTransform(a,b,c,d,e,f){st.m={a:+a,b:+b,c:+c,d:+d,e:+e,f:+f}},getTransform(){return{...st.m}},
   fillRect(x,y,w,h){if(st.globalAlpha<=0)return;if(st.fillStyle?.__bsGradient){fillGradientRect(st.fillStyle,x,y,w,h);return}let c=mulAlpha(parseColor(st.fillStyle),st.globalAlpha);emitSolidQuad(rectCorners(st.m,x,y,w,h),[c,c,c,c],st.globalCompositeOperation)},
   strokeRect(x,y,w,h){if(st.globalAlpha<=0)return;let p=rectCorners(st.m,x,y,w,h),c=mulAlpha(parseColor(st.strokeStyle),st.globalAlpha);lineQuad(p[0],p[1],st.lineWidth,c);lineQuad(p[1],p[3],st.lineWidth,c);lineQuad(p[3],p[2],st.lineWidth,c);lineQuad(p[2],p[0],st.lineWidth,c)},
   drawImage(src,...a){if(st.globalAlpha<=0)return;let r=textureFor(src);if(!r)return;let sx=0,sy=0,sw=r.w,sh=r.h,dx,dy,dw,dh;if(a.length===2){[dx,dy]=a;dw=sw;dh=sh}else if(a.length===4){[dx,dy,dw,dh]=a}else if(a.length===8){[sx,sy,sw,sh,dx,dy,dw,dh]=a}else return;let uv;if(r.self){uv=[sx/logicalW,1-sy/logicalH,(sx+sw)/logicalW,1-(sy+sh)/logicalH]}else uv=[sx/r.w,sy/r.h,(sx+sw)/r.w,(sy+sh)/r.h];let corners=rectCorners(st.m,dx,dy,dw,dh),base=[1,1,1,st.globalAlpha],fxOn=false;if(st.shadowBlur>0){try{fxOn=typeof bsEffectsEnabled!=='function'||bsEffectsEnabled()}catch{}}if(st.shadowBlur>0&&fxOn){let sc=mulAlpha(parseColor(st.shadowColor),st.globalAlpha*.24),o=Math.max(.35,Math.min(2.5,st.shadowBlur*.18));for(const [ox,oy] of [[-o,0],[o,0],[0,-o],[0,o]]){let cm=st.m,c2=rectCorners({a:cm.a,b:cm.b,c:cm.c,d:cm.d,e:cm.e+ox,f:cm.f+oy},dx,dy,dw,dh);quad(r.tex,null,c2,uv,sc,st.globalCompositeOperation,st.filter,true)}}quad(r.tex,null,corners,uv,base,st.globalCompositeOperation,st.filter,false)},
   beginPath(){paths=[];sub=null;userLast=null},moveTo(x,y){sub=[];paths.push(sub);sub.push(matPoint(st.m,x,y));userLast=[x,y]},lineTo(x,y){if(!sub)this.moveTo(x,y);else{sub.push(matPoint(st.m,x,y));userLast=[x,y]}},closePath(){if(sub?.length>1){let a=sub[0],b=sub[sub.length-1];if(a[0]!==b[0]||a[1]!==b[1])sub.push([...a])}},
   rect(x,y,w,h){this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.closePath()},
   quadraticCurveTo(cx,cy,x,y){if(!userLast){this.moveTo(x,y);return}let [x0,y0]=userLast;for(let i=1;i<=10;i++){let t=i/10,q=1-t,px=q*q*x0+2*q*t*cx+t*t*x,py=q*q*y0+2*q*t*cy+t*t*y;sub.push(matPoint(st.m,px,py))}userLast=[x,y]},
   arc(cx,cy,r,a0,a1,ccw=false){let delta=a1-a0;if(!ccw&&delta<0)delta+=Math.PI*2;if(ccw&&delta>0)delta-=Math.PI*2;let n=Math.max(8,Math.min(72,Math.ceil(Math.abs(delta)*Math.max(8,r*.75)/(Math.PI*2))));if(!sub){sub=[];paths.push(sub)}for(let i=0;i<=n;i++){let a=a0+delta*i/n,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r,p=matPoint(st.m,px,py);if(i===0&&sub.length){let lp=sub[sub.length-1];if(Math.hypot(lp[0]-p[0],lp[1]-p[1])>.001)sub.push(p)}else sub.push(p)}userLast=[cx+Math.cos(a1)*r,cy+Math.sin(a1)*r]},
   ellipse(cx,cy,rx,ry,rot,a0,a1,ccw=false){let delta=a1-a0;if(!ccw&&delta<0)delta+=Math.PI*2;if(ccw&&delta>0)delta-=Math.PI*2;let n=Math.max(10,Math.min(80,Math.ceil(Math.abs(delta)*Math.max(10,Math.max(rx,ry)*.75)/(Math.PI*2)))),cs=Math.cos(rot),sn=Math.sin(rot);if(!sub){sub=[];paths.push(sub)}for(let i=0;i<=n;i++){let a=a0+delta*i/n,qx=Math.cos(a)*rx,qy=Math.sin(a)*ry,px=cx+qx*cs-qy*sn,py=cy+qx*sn+qy*cs;sub.push(matPoint(st.m,px,py))}userLast=[cx+Math.cos(a1)*rx,cy+Math.sin(a1)*ry]},
   fill(){if(st.globalAlpha<=0)return;for(const p of paths){let q=p.length>2&&p[0][0]===p[p.length-1][0]&&p[0][1]===p[p.length-1][1]?p.slice(0,-1):p;fillPoly(q,st.fillStyle)}},
   stroke(){if(st.globalAlpha<=0)return;let c=mulAlpha(parseColor(st.strokeStyle),st.globalAlpha);for(const p of paths){for(let i=1;i<p.length;i++)lineQuad(p[i-1],p[i],st.lineWidth,c);if(st.lineCap==='round'&&p.length){for(const z of [p[0],p[p.length-1]]){let pts=[],n=10;for(let i=0;i<n;i++){let a=i*Math.PI*2/n;pts.push([z[0]+Math.cos(a)*st.lineWidth*.5,z[1]+Math.sin(a)*st.lineWidth*.5])}fillPoly(pts,st.strokeStyle)}}}},
   clip(){let b=pathBounds();if(!b)return;if(st.clip){let x0=Math.max(st.clip.x,b.x),y0=Math.max(st.clip.y,b.y),x1=Math.min(st.clip.x+st.clip.w,b.x+b.w),y1=Math.min(st.clip.y+st.clip.h,b.y+b.h);b={x:x0,y:y0,w:Math.max(0,x1-x0),h:Math.max(0,y1-y0)}}st.clip=b;applyClip()},
   createLinearGradient(...a){return gradient('linear',a)},createRadialGradient(...a){return gradient('radial',a)}
  };

  function setLogicalSize(w,h){if(w===logicalW&&h===logicalH)return;flush();logicalW=w;logicalH=h;gl.useProgram(quadProgram);gl.uniform2f(uLogical,logicalW,logicalH);quadBound=false;resize(renderScale)}
  function resize(scale){scale=[1,2,3,4,8].includes(scale)?Math.min(scale,maxRenderScale):4;if(scale===renderScale&&canvas.width===logicalW*scale&&canvas.height===logicalH*scale)return false;renderScale=scale;renderW=logicalW*scale;renderH=logicalH*scale;allocTargets();return true}
  function beginFrame(scale=4){resize(scale);counters.drawCalls=0;counters.vertices=0;counters.textureUploads=0;counters.textureBinds=counters.samplerBinds=counters.materialUpdates=0;frameId++;quadBound=false;boundBlend=null;boundTextures.fill(null);boundSamplers.fill(null);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFbo);gl.viewport(0,0,renderW,renderH);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);st=defaultState();vcount=0}
  function endScene(){flush();quadBound=false;boundBlend=null;gl.disable(gl.SCISSOR_TEST);for(let i=0;i<TEXTURE_SLOTS;i++)gl.bindSampler(i,null);boundSamplers.fill(null);boundTextures.fill(null)}
  function bindSceneTexture(unit=0){endScene();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,sceneTex)}
  function bindDefault(){flush();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,renderW,renderH)}
  function info(){return{gl,canvas,sceneTexture:sceneTex,sceneFramebuffer:sceneFbo,renderScale,renderW,renderH,logicalW,logicalH,linearSampler,nearestSampler,frameId}}
  function stats(){return{...counters,frameId,renderW,renderH,textureSlots:TEXTURE_SLOTS,gradientCacheSize:gradientTextures.size,colorCacheSize:cssColorCache.size,colorCacheLimit:COLOR_CACHE_LIMIT,filterCacheSize:filterCache.size,filterCacheLimit:FILTER_CACHE_LIMIT,stackDepth:stack.length}}
  // Opaque terrain tiles stay entirely on the GPU: no readback, canvas copy, or
  // per-frame texture upload. Explicit disposal keeps the world cache bounded.
  const bakedImages192=new Set();
  function bakeScene192(draw,scale=1,transparent=false){
   flush();const old={st,paths,sub,userLast,stack:stack.slice(),w:renderW,h:renderH};
   let tex=null,fbo=null,ok=false;
   try{
    renderW=logicalW*scale;renderH=logicalH*scale;tex=makeTex(renderW,renderH);fbo=gl.createFramebuffer();
    if(!fbo)throw Error('Terrain framebuffer allocation failed');
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Terrain framebuffer incomplete');
    gl.viewport(0,0,renderW,renderH);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.clearColor(0,0,0,transparent?0:1);gl.clear(gl.COLOR_BUFFER_BIT);gl.colorMask(true,true,true,transparent);
    st=defaultState();stack.length=0;paths=[];sub=userLast=null;quadBound=false;boundBlend=null;boundTextures.fill(null);boundSamplers.fill(null);
    draw();flush();const image={width:logicalW,height:logicalH};
    texCache.set(image,{tex,w:logicalW,h:logicalH,self:true,sig:`${logicalW}x${logicalH}`});bakedImages192.add(image);ok=true;return image;
   }finally{
    vcount=0;batchTextures.length=0;if(fbo)gl.deleteFramebuffer(fbo);if(!ok&&tex)gl.deleteTexture(tex);
    renderW=old.w;renderH=old.h;st=old.st;paths=old.paths;sub=old.sub;userLast=old.userLast;stack.length=0;stack.push(...old.stack);
    gl.colorMask(true,true,true,true);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFbo);gl.viewport(0,0,renderW,renderH);quadBound=false;boundBlend=null;boundTextures.fill(null);boundSamplers.fill(null);applyClip();
   }
  }
  function disposeBake192(image){if(!bakedImages192.delete(image))return false;flush();const rec=texCache.get(image);if(rec)gl.deleteTexture(rec.tex);texCache.delete(image);boundTextures.fill(null);return true}
  return{setLogicalSize,withDitherCircle224,maxRenderScale,stats,ctx,gl,resize,beginFrame,endScene,bindSceneTexture,bindDefault,info,bakeScene192,disposeBake192,get sceneTexture(){return sceneTex},get sceneFramebuffer(){return sceneFbo},get renderScale(){return renderScale},get renderW(){return renderW},get renderH(){return renderH},get logicalW(){return logicalW},get logicalH(){return logicalH}};
 }
};

// ============================================================================
// MERGED FROM: src/modules/00-foundation.js
// ============================================================================
// Byte Swarm modular extraction: original lines 40-108.
// DOM handles, asset bootstrap, shared runtime state, facing helpers.

const bsRuntime=window.ByteSwarmRuntime;
if(!bsRuntime)throw new Error('BYTE SWARM runtime object is missing');
function bsRequire(condition,message,scope='runtime'){return bsRuntime.require(condition,message,scope)}
const bsRequiredAssetPromises=[],bsRequiredAssetMeta=[];
const bsImageLoadState=new WeakMap();
function bsImageReady(img){return !!(img&&img.complete&&img.naturalWidth>0&&img.naturalHeight>0)}
function bsLoadRequiredImage(img,path,onload){
 bsRequire(img instanceof Image,`Invalid image handle for ${path}`,'asset');
 let prior=bsImageLoadState.get(img);
 if(prior){
  bsRequire(prior.path===path,`Image handle already bound to ${prior.path}, cannot rebind to ${path}`,'asset');
  return prior.promise
 }
 if(bsImageReady(img)){
  if(onload)onload(img);
  const done=Promise.resolve(img);bsImageLoadState.set(img,{path,promise:done});return done
 }
 const pending=new Promise((resolve,reject)=>{
  img.addEventListener('load',()=>{if(!bsImageReady(img)){reject(new Error(`Required image has no pixels: ${path}`));return}if(onload)onload(img);resolve(img)},{once:true});
  img.addEventListener('error',()=>{let err=new Error(`Required image failed to load: ${path}`);if(navigator.onLine===false)err.bsExpectedOfflineResource=true;reject(err)},{once:true});
 });
 bsImageLoadState.set(img,{path,promise:pending});img.src=path;return pending
}
function bsLoadBootImage(img,path,onload){const p=bsLoadRequiredImage(img,path,onload);bsRequiredAssetPromises.push(p);bsRequiredAssetMeta.push({path,promise:p});return img}
async function bsWaitRequiredAssets(){let done=0,total=bsRequiredAssetMeta.length;await Promise.all(bsRequiredAssetMeta.map(async e=>{await e.promise;done++;window.ByteSwarmBootstrap?.assetProgress?.('BOOT ASSETS',done,total,e.path)}))}

const c=document.querySelector('#game');bsRequire(c,'Missing #game canvas','dom');
bsRequire(window.ByteSwarmNativeGpu2D?.create,'Native WebGL2 context factory unavailable','webgl2');
const bsGpu=window.ByteSwarmNativeGpu2D.create(c,480,270),x=bsGpu.ctx;bsRequire(x,'Native WebGL2 game context unavailable','webgl2');x.imageSmoothingEnabled=true;
const uiTextCanvas=document.querySelector('#ui-text');bsRequire(uiTextCanvas,'Missing #ui-text canvas','dom');
const ux=uiTextCanvas.getContext('2d',{alpha:true});bsRequire(ux,'2D UI text context unavailable','dom');ux.imageSmoothingEnabled=true;
const interactableArt=new Image();let interactableArtReady=false;
const breakableDropArt=new Image();let breakableDropArtReady=false;
const art={characters:new Image(),chest:new Image(),bosses:new Image(),bosses2:new Image(),bosses3:new Image(),charactersReady:false,chestReady:false};
bsLoadBootImage(art.characters,'assets/character-atlas.png',()=>art.charactersReady=true);
const stageTileAtlases=Array.from({length:4},()=>new Image());
function bsStageTileReady(stageIndex=stage){let si=((stageIndex%20)+20)%20;return bsImageReady(stageTileAtlases[Math.floor(si/6)])}
function bsBossArtForId(bossId){bsRequire(Number.isInteger(bossId)&&bossId>=0&&bossId<18,`Invalid boss id: ${bossId}`,'asset');return [art.bosses,art.bosses2,art.bosses3][Math.floor(bossId/6)]}
function bsBossArtReadyForId(bossId){return bsImageReady(bsBossArtForId(bossId))}
const minuteEliteArt=new Image();let minuteEliteArtReady=false;bsLoadBootImage(minuteEliteArt,'assets/elite-atlases/elite-minute-atlas.png',()=>minuteEliteArtReady=true);
const dangerIndicatorArt=new Image();let dangerIndicatorArtReady=false;
const elementalEffectsArt=new Image();let elementalEffectsArtReady=false;
const explosionFrameArt=[new Image(),new Image()];let explosionFrameArtReady=[false,false];
const poisonDotArt=new Image();let poisonDotArtReady=false;
let flameWipeT=0;
let W=480,H=270;const touchCapable=navigator.maxTouchPoints>0||matchMedia?.('(pointer:coarse)').matches;let scene='title',player,enemies,bullets,gems,particles,texts,rings,time,spawn,level,xp,need,choices,selected,kills,shake,runScore,saved,enemyShots,loot,nextBoss,banner,audio,musicTick=0,musicStep=0,musicTrack=0,lootSpawn=0,checkpointClock=0,hasCheckpoint=false,camX=0,camY=0,stage=0,chestLeft=0,bossCallout=null,finalSummoned=false,rerollsLeft=0,storeEliteSpawned=false,knifeEliteSpawned=false,bikeEliteSpawned=false,scooterEliteSpawned=false;
const C={ink:'#11152b',night:'#171d36',grid:'#242c4b',white:'#edf7ff',blue:'#69d7ff',cyan:'#a7ffff',pink:'#ff6ba6',red:'#ff5265',orange:'#ffc66d',green:'#80e890',yellow:'#ffeb70',muted:'#8895b8'};

// High-resolution text plane. Gameplay coordinates remain deliberately 480x270,
// while the native WebGL2 renderer rasterizes art at the selected physical resolution.
// Text stays on its separate transparent UI plane for crisp typography.
let bsUiTextFrameActive=false,bsUiTextFrameOpacity=0;
let bsUiTextLayoutDirty=true,bsUiTextDpr=0;
const bsTextRasterCache=new Map(),BS_TEXT_CACHE_BYTES=8*1024*1024;
const bsTextCacheStats={hits:0,misses:0,bytes:0,entries:0,layoutReads:0};
const bsInvalidateTextLayout=()=>{bsUiTextLayoutDirty=true};
window.addEventListener('resize',bsInvalidateTextLayout);
window.addEventListener('scroll',bsInvalidateTextLayout,true);
document.addEventListener('fullscreenchange',bsInvalidateTextLayout);
window.visualViewport?.addEventListener('resize',bsInvalidateTextLayout);
window.visualViewport?.addEventListener('scroll',bsInvalidateTextLayout);
if(typeof ResizeObserver==='function')new ResizeObserver(bsInvalidateTextLayout).observe(c);
function bsClearTextRasterCache(){bsTextRasterCache.clear();bsTextCacheStats.bytes=bsTextCacheStats.entries=0}
document.fonts?.addEventListener('loadingdone',bsClearTextRasterCache);
function bsStudioIntroTextOpacity(){
 bsRequire(typeof bsStudioIntroState==='function','Studio intro state provider is missing','ui');
 const st=bsStudioIntroState();
 if(!st)return 1;
 if(st.phase==='reveal')return Math.max(0,Math.min(1,st.t));
 return 0
}
function bsSyncUiTextCanvas(){
 const dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1));
 if(!bsUiTextLayoutDirty&&dpr===bsUiTextDpr)return true;
 const r=c.getBoundingClientRect();bsTextCacheStats.layoutReads++;
 if(!(r.width>0&&r.height>0))return false;
 uiTextCanvas.style.left=`${r.left}px`;uiTextCanvas.style.top=`${r.top}px`;
 uiTextCanvas.style.width=`${r.width}px`;uiTextCanvas.style.height=`${r.height}px`;
 const pw=Math.max(1,Math.round(r.width*dpr)),ph=Math.max(1,Math.round(r.height*dpr));
 if(uiTextCanvas.width!==pw||uiTextCanvas.height!==ph){
  uiTextCanvas.width=pw;uiTextCanvas.height=ph;ux.imageSmoothingEnabled=true;bsClearTextRasterCache()
 }
 bsUiTextLayoutDirty=false;bsUiTextDpr=dpr;
 return true
}
function bsBeginTextFrame(){
 // Sample the studio/title transition once for the whole frame. Calling the time-based
 // intro state again later in the same frame can cross the reveal boundary after this
 // canvas was hidden, which used to make a valid title draw look like a renderer failure.
 bsUiTextFrameOpacity=bsStudioIntroTextOpacity();
 bsUiTextFrameActive=bsUiTextFrameOpacity>0;
 if(!bsUiTextFrameActive){
  if(uiTextCanvas.style.display!=='none'){
   ux.setTransform(1,0,0,1,0,0);ux.clearRect(0,0,uiTextCanvas.width,uiTextCanvas.height);
   uiTextCanvas.style.display='none'
  }
  return
 }
 bsRequire(bsSyncUiTextCanvas(),'High-resolution text canvas has no display rect','ui');
 if(uiTextCanvas.style.display!=='block')uiTextCanvas.style.display='block';
 const opacity=String(bsUiTextFrameOpacity);if(uiTextCanvas.style.opacity!==opacity)uiTextCanvas.style.opacity=opacity;
 ux.setTransform(1,0,0,1,0,0);ux.clearRect(0,0,uiTextCanvas.width,uiTextCanvas.height);
 ux.setTransform(uiTextCanvas.width/W,0,0,uiTextCanvas.height/H,0,0)
}
function bsTextScreenPoint(px,py){
 bsRequire(typeof x.getTransform==='function','Canvas transform API is unavailable','ui');
 const m=x.getTransform();bsRequire(m,'Canvas transform is unavailable','ui');
 return{x:m.a*px+m.c*py+m.e,y:m.b*px+m.d*py+m.f}
}
function bsTextFrameAllowsDraw(){return bsUiTextFrameActive}
// Rasterize complete text runs once, preserving shaping/kerning and the exact UI font.
// Repeated frames only blit cached images on the high-DPI overlay; no low-res text or
// full-frame texture upload. Keep both pixel memory and object count strictly bounded.
function bsDrawCachedText(s,pt,fs,col,align,family,weight=600,keyline=true){
 const sx=uiTextCanvas.width/W,sy=uiTextCanvas.height/H,font=`${weight} ${fs}px ${family}`;
 const key=JSON.stringify([s,font,col,keyline,sx,sy]);let entry=bsTextRasterCache.get(key);
 if(entry){bsTextCacheStats.hits++;bsTextRasterCache.delete(key);bsTextRasterCache.set(key,entry)}
 else{
  bsTextCacheStats.misses++;ux.save();ux.font=font;ux.textAlign='left';ux.textBaseline='middle';const m=ux.measureText(s);ux.restore();
  const pad=Math.max(2,fs*.15),left=Math.min(0,-(m.actualBoundingBoxLeft||0))-pad,top=-(m.actualBoundingBoxAscent||fs)-pad;
  const width=Math.max(m.width,m.actualBoundingBoxRight||0)-left+pad,height=(m.actualBoundingBoxDescent||fs*.5)-top+pad;
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(width*sx));cv.height=Math.max(1,Math.ceil(height*sy));
  const g=cv.getContext('2d');g.setTransform(sx,0,0,sy,-left*sx,-top*sy);g.font=font;g.textAlign='left';g.textBaseline='middle';g.lineJoin='round';g.miterLimit=2;
  if(keyline){g.strokeStyle='rgba(3,5,12,.88)';g.lineWidth=Math.max(.55,fs*.075);g.strokeText(s,0,0)}g.fillStyle=col;g.fillText(s,0,0);
  entry={cv,left,top,advance:m.width,bytes:cv.width*cv.height*4};
  while(bsTextRasterCache.size&&(bsTextRasterCache.size>=384||bsTextCacheStats.bytes+entry.bytes>BS_TEXT_CACHE_BYTES)){const oldest=bsTextRasterCache.keys().next().value;bsTextCacheStats.bytes-=bsTextRasterCache.get(oldest).bytes;bsTextRasterCache.delete(oldest)}
  if(entry.bytes<=BS_TEXT_CACHE_BYTES){bsTextRasterCache.set(key,entry);bsTextCacheStats.bytes+=entry.bytes}bsTextCacheStats.entries=bsTextRasterCache.size;
 }
 const offset=align==='center'?entry.advance*.5:(align==='right'||align==='end'?entry.advance:0);
 ux.drawImage(entry.cv,pt.x-offset+entry.left,pt.y+entry.top,entry.cv.width/sx,entry.cv.height/sy);
 return true;
}
function bsDrawHiResText(t,px,py,size=8,col=C.white,align='left'){
 if(!bsUiTextFrameActive||uiTextCanvas.style.display==='none')return false;
 const s=String(t),fs=Math.max(6,Number(size)||8),weight=fs>=11?700:600,pt=bsTextScreenPoint(px,py);
 return bsDrawCachedText(s,pt,fs,col,align,'ui-monospace,"Cascadia Mono","SFMono-Regular",Menlo,Consolas,"Liberation Mono",monospace',weight)
}
function bsFillHiResRect(px,py,w,h,col='rgba(5,5,14,.96)'){
 if(!bsUiTextFrameActive||uiTextCanvas.style.display==='none')return false;
 const p1=bsTextScreenPoint(px,py),p2=bsTextScreenPoint(px+w,py+h),rx=Math.min(p1.x,p2.x),ry=Math.min(p1.y,p2.y),rw=Math.abs(p2.x-p1.x),rh=Math.abs(p2.y-p1.y);
 ux.save();ux.fillStyle=col;ux.fillRect(rx,ry,rw,rh);ux.restore();
 return true
}

// High-churn gameplay object pools. Mobile Safari is especially sensitive to the
// allocation/GC churn created by late-run evolved weapons and dense enemy waves.
// These pools preserve gameplay counts; they only recycle dead projectile/enemy objects.
const BS_POOL_LIMITS={enemy:1536,bullet:3072,enemyShot:1536,gem:4096,particle:4096,text:3072,ring:256,ghost:32,blast:96};
const bsObjectPools={enemy:[],bullet:[],enemyShot:[],gem:[],particle:[],text:[],ring:[],ghost:[],blast:[]};
const bsPoolStats=Object.fromEntries(Object.keys(bsObjectPools).map(k=>[k,{created:0,reused:0,released:0}]));
let bsPoolSpawnSerial=0;
function bsPoolTake(kind){
 const pool=bsObjectPools[kind],stats=bsPoolStats[kind];
 bsRequire(Array.isArray(pool)&&stats,`Unknown object pool kind: ${kind}`,'pool');
 let o=pool.pop();
 if(o){
  stats.reused++;
  // Keep the object shape and reusable hit containers, but neutralize stale state.
  for(const k in o)if(k!=='hits'&&k!=='hitCd'&&k!=='hitList')o[k]=undefined;
 }else{o={};stats.created++}
 if(kind==='bullet'){
  if(!Array.isArray(o.hits))o.hits=[];
  else o.hits.length=0;
 }else if(kind==='ring'){
  if(!(o.hitCd instanceof Map))o.hitCd=new Map();else o.hitCd.clear();
  if(!Array.isArray(o.hitList))o.hitList=[];else o.hitList.length=0;
 }
 o._bsPoolKind=kind;o._bsPooled=false;o._bsSpawnId=++bsPoolSpawnSerial;
 return o
}
function bsPoolRelease(kind,o){
 if(!o||o._bsPooled)return;
 const pool=bsObjectPools[kind],limit=BS_POOL_LIMITS[kind],stats=bsPoolStats[kind];
 bsRequire(Array.isArray(pool)&&Number.isFinite(limit)&&stats,`Unknown object pool kind: ${kind}`,'pool');
 bsRequire(!o._bsPoolKind||o._bsPoolKind===kind,`Pool kind mismatch: ${o._bsPoolKind} -> ${kind}`,'pool');
 if(kind==='enemy'){
  o.grabbed=null;o.burnSource=null;o.poisonSource=null
 }else if(kind==='bullet'){
  o.targetBoss=null;o.bsHomeTarget=null;if(Array.isArray(o.hits))o.hits.length=0;
  if(Array.isArray(o.bsPropHits212))o.bsPropHits212.length=0;
  if(Array.isArray(o.bsCrateHits212))o.bsCrateHits212.length=0;
  o.bsReflectedShot212=null
 }else if(kind==='ring'){
  if(Array.isArray(o.hitList))o.hitList.length=0;
  if(o.hitCd instanceof Map)o.hitCd.clear()
 }
 o._bsPooled=true;
 if(pool.length<limit){pool.push(o);stats.released++}
}
const BS_GEM_VARIANTS=[
 {key:'shard',value:1,col:'#72ff91',accent:'#d8ffe2',shape:'triangle',size:3.2,spin:.18},
 {key:'hex',value:2,col:'#52e4ff',accent:'#d5f8ff',shape:'hexagon',size:3.4,spin:-.14},
 {key:'kite',value:4,col:'#ff5d8f',accent:'#ffd4e1',shape:'kite',size:4.0,spin:.12},
 {key:'sun',value:8,col:'#ffd85a',accent:'#fff4bd',shape:'octagon',size:4.2,spin:-.10},
 {key:'void',value:16,col:'#b56cff',accent:'#ecd9ff',shape:'star',size:4.7,spin:.16},
 {key:'core',value:40,col:'#eefcff',accent:'#63ecff',shape:'crystal',size:5.1,spin:-.08}
];
const BS_GEM_VALUE_TO_TIER={1:0,2:1,4:2,8:3,16:4,40:5};
function bsGemBaseTier(v){const i=BS_GEM_VALUE_TO_TIER[v];bsRequire(Number.isInteger(i),`Unsupported gem XP value: ${v}`,'gem');return i}
function bsGemPromotedTier(base){
 if(base>=BS_GEM_VARIANTS.length-1)return base;
 const r=Math.random();let bump=r<.0025?3:r<.015?2:r<.075?1:0;
 return Math.min(BS_GEM_VARIANTS.length-1,base+bump)
}
function bsPushGem(x0,y0,v){
 const base=bsGemBaseTier(v),tier=bsGemPromotedTier(base),def=BS_GEM_VARIANTS[tier],o=bsPoolTake('gem');
 o.x=x0;o.y=y0;o.v=def.value;o.gem=def.key;o.gemTier=tier;o.taken=false;gems.push(o);return o
}
function bsPushParticle(x0,y0,vx0,vy0,t,col){let o=bsPoolTake('particle');o.x=x0;o.y=y0;o.vx=vx0;o.vy=vy0;o.t=t;o.col=col;particles.push(o);return o}
function bsPushRing(x0,y0,radius,life,maxLife,col,key){let o=bsPoolTake('ring');o.ringKind='pulse';o.x=x0;o.y=y0;o.radius=radius;o.life=life;o.maxLife=maxLife;o.col=col;o.key=key;rings.push(o);return o}
function bsPoolCompact(kind,arr,keep){
 let w=0;
 for(let i=0;i<arr.length;i++){
  const o=arr[i];
  if(keep(o)){arr[w++]=o}
  else bsPoolRelease(kind,o)
 }
 arr.length=w;return arr
}
function bsCompactInPlace(arr,keep){let w=0;for(let i=0;i<arr.length;i++){let o=arr[i];if(keep(o))arr[w++]=o}arr.length=w;return arr}
function bsRecycleActivePoolArrays(){
 if(Array.isArray(enemies))for(const e of enemies)bsPoolRelease('enemy',e);
 if(Array.isArray(bullets))for(const b of bullets)bsPoolRelease('bullet',b);
 if(Array.isArray(enemyShots))for(const s of enemyShots)bsPoolRelease('enemyShot',s);
 if(Array.isArray(gems))for(const g of gems)bsPoolRelease('gem',g);
 if(Array.isArray(particles))for(const p of particles)bsPoolRelease('particle',p);
 if(Array.isArray(texts))for(const t of texts)bsPoolRelease('text',t);
 if(Array.isArray(rings))for(const r of rings)bsPoolRelease('ring',r);
 bsRequire(Array.isArray(playerGhosts),'Player ghost pool is missing','pool');for(const g of playerGhosts)bsPoolRelease('ghost',g);playerGhosts.length=0
}
// Authored sprite facing metadata. Cell order is top-left -> top-right, then bottom-left -> bottom-right.
// -1 = source art faces LEFT, 1 = source art faces RIGHT, 0 = symmetric/front-facing art.
const stageEnemyFacing=[
 [ 1, 1, 1,  1, 0, 1], // stage 01 redesigned: battery hover drone is front-facing
 [ 1, 1, 1,  1, 1, 1], // stage 02 redesigned
 [ 1, 1, 1,  1, 1, 1], // stage 03 redesigned
 [ 1, 1, 0,  1, 1, 1], // stage 04 redesigned: surveillance hoverbot is front-facing
 [ 0, 1, 0,  1, 1, 0], // stage 05 redesigned: flower, mushroom and seed drone are front-facing
 [ 1,-1, 1, -1,-1, 1], // stage 06
 [ 0,-1,-1, -1, 0,-1], // stage 07
 [-1, 1,-1, -1,-1,-1], // stage 08
 [ 1, 1,-1,  1,-1,-1], // stage 09
 [ 1, 0,-1,  0,-1, 0], // stage 10
 [ 1,-1,-1,  1, 1, 1], // stage 11
 [-1,-1,-1, -1,-1,-1], // stage 12
 [ 1, 1, 1,  1, 1, 1], // stage 13
 [-1,-1,-1, -1,-1,-1], // stage 14
 [ 1, 1,-1,  1, 1,-1], // stage 15
 [ 1, 1, 1,  1,-1,-1], // stage 16
 [ 1,-1,-1,  1,-1,-1], // stage 17
 [ 1, 1,-1,  1, 1, 1], // stage 18
 [ 1, 0, 0, -1, 0,-1], // stage 19
 [ 1,-1, 1,  1,-1,-1]  // stage 20
];
const stage1MinuteEliteFacing=[-1,-1,-1,-1];
const bossAtlasFacing=[0,-1,-1,1,-1,-1];
function facingScale(e,authoredFacing){return authoredFacing===0?1:(e.face||1)*authoredFacing}
function stageFacingTransform(e,stageIndex,id,squish=0){
 const authored=stageEnemyFacing[stageIndex]?.[id] ?? 1;
 if(authored!==0)return{sx:facingScale(e,authored)/(1+squish),sy:1+squish,rot:0,skew:0};
 // Symmetric/front-facing sprites: fake directionality without mirroring the art.
 // Horizontal squeeze + slight player-facing lean. Stage 10 also teeter-totters.
 const toward=e.face||1;
 const teeter=stageIndex===9?Math.sin(time*5.4+(e.wiggle||0))*.12:0;
 return{
  sx:.84/(1+squish),
  sy:1+squish,
  rot:toward*.055+teeter,
  skew:toward*.07
 };
}
function stageEnemySourceRect(img,stageIndex,id){
 let cw=img.width/3,ch=img.height/2,sx=(id%3)*cw,sy=Math.floor(id/3)*ch,sw=cw,sh=ch;
 if(stageIndex===2&&(id===1||id===2))sh=Math.max(1,ch-20);
 if(stageIndex===2&&id===1){sx+=10;sw=Math.max(1,cw-10)}
 if(stageIndex===3&&id===1){sx+=6;sw=Math.max(1,cw-6)}
 if(stageIndex===3&&id===4)sw=Math.max(1,cw-6);
 return{sx,sy,sw,sh}
}

// ============================================================================
// MERGED FROM: src/modules/01-game-data.js
// ============================================================================
// Byte Swarm modular extraction: original lines 109-143.
// weapon/item/boss/stage catalogs and evolution metadata.

const weaponArt=Array.from({length:6},()=>new Image()),itemArt=new Image(),evolutionArt=Array.from({length:2},()=>new Image()),stageEnemyArt=Array.from({length:20},()=>new Image()),deathPoopArt=new Image(),poopTechArt={stinkSensor:new Image(),biohazardBoots:new Image(),turdHerder:new Image(),sewerSovereign:new Image()},weaponSprites={wand:[0,0],axe:[0,1],aura:[0,2],orb:[0,3],fireball:[0,4],ice:[0,5],spark:[1,0],needle:[1,1],shuriken:[1,2],flame:[1,3],holy:[1,4],bomb:[1,5],fork:[2,0],saw:[2,1],shield:[2,2],mace:[2,3],comet:[2,4],slime:[2,5],bone:[3,0],rose:[3,1],void:[3,2],boomer:[3,3],drill:[3,4],star:[3,5],bubble:[4,0],tooth:[4,1],mushroom:[4,2],cross:[4,3],cannon:[4,4],boombox:[4,5],mirror:[5,0],phoenix:[5,1],rainbow:[5,2],laser:[5,3]},weaponFacing={wand:0,fireball:-7*Math.PI/9,ice:Math.PI,spark:Math.PI/4,needle:Math.PI/4,fork:Math.PI,comet:0,slime:0,drill:0,tooth:0,cannon:0,boombox:0,phoenix:Math.PI/4,rainbow:0},itemSprites={hp:0,speed:1,magnet:2,armor:3,haste:4,power:5,growth:6,luck:7,regen:8,duration:9,pierce:10,crit:11,velocity:12,radius:13},evolutionSprites={};
const evolutionSpriteOrder=['wand','needle','aura','tooth','axe','phoenix','orb','mirror','shield','mace','fireball','cannon','ice','comet','spark','rainbow','flame','rose','holy','void','shuriken','drill','fork','cross','slime','bubble','bomb','star'];
for(let i=0;i<evolutionSpriteOrder.length;i++)evolutionSprites[evolutionSpriteOrder[i]]=[i<15?0:1,i<15?i:i-15];
const EVOLUTION_ATLAS_FILES=['assets/weapon-atlases/evolution-atlas-a-source.png','assets/weapon-atlases/evolution-atlas-b-source.png'];
let weaponArtReady=false,itemArtReady=false,evolutionArtReady=false;
function bsStageEnemyReady(stageIndex=stage){let si=((stageIndex%20)+20)%20;return bsImageReady(stageEnemyArt[si])}
const bossDefs=[['SPIDER QUEEN','web'],['GYRO LECTER','burst'],['GLITCH IDOL','spiral'],['VOID ORACLE','homing'],['MUSHROOM TYRANT','bloom'],['ARCADE DRAGON','wave'],['LASER LOBSTER','web'],['DUMPSTER PALADIN','burst'],['CRT NECROMANCER','spiral'],['VOIDLANDLORD','homing'],['SPORE TITAN','bloom'],['COIN-OP WYRM','wave'],['WIRE WIDOW','web'],['TRASH FORTRESS','burst'],['HOLOGRAM PHARAOH','spiral'],['ABYSS MONARCH','homing'],['PLAGUE FLOWER','bloom'],['ARCADE LEVIATHAN','wave']];
const stageRosters=[['bug','skitter','bug','tank'],['skitter','bug','tank','skitter'],['tank','bug','tank','skitter'],['bug','tank','skitter','bug'],['skitter','skitter','bug','tank'],['tank','bug','skitter','tank'],['bug','bug','tank','skitter'],['skitter','tank','bug','skitter'],['tank','skitter','tank','bug'],['bug','skitter','tank','tank'],['skitter','bug','skitter','tank'],['tank','bug','bug','skitter'],['bug','tank','bug','skitter'],['skitter','tank','skitter','bug'],['tank','skitter','bug','tank'],['bug','skitter','skitter','tank'],['skitter','bug','tank','bug'],['tank','tank','skitter','bug'],['bug','tank','skitter','skitter'],['skitter','tank','bug','tank']];
const weapons={
  wand:{name:'MAGIC WAND',desc:'fires at nearest bug',col:C.cyan,level:1,cd:.75,t:0,damage:9,shots:1,speed:145,mode:'bolt'},
  axe:{name:'SPINNING AXE',desc:'heavy arc projectiles',col:C.orange,level:0,cd:1.4,t:0,damage:19,shots:1,speed:92,mode:'axe'},
  aura:{name:'BYTE AURA',desc:'burns nearby bugs',col:C.pink,level:0,cd:.55,t:0,damage:7,shots:1,speed:0,mode:'pulse'},
  orb:{name:'ORBITAL DISK',desc:'a saw disk circles you',col:C.yellow,level:0,cd:1.5,t:0,damage:12,shots:1,speed:0,mode:'orbit'}
};
const items={hp:{name:'HEART CHIP',col:C.red,level:0,max:5,desc:'+10 max HP'},speed:{name:'TURBO BOOTS',col:C.green,level:0,max:5,desc:'+12% move speed'},magnet:{name:'MAGNET CORE',col:C.cyan,level:0,max:5,desc:'+30% gem pull'},armor:{name:'FIREWALL',col:C.blue,level:0,max:5,desc:'+8% damage resist'},haste:{name:'CLOCK CHIP',col:C.yellow,level:0,max:5,desc:'+10% attack rate'},power:{name:'OVERCLOCK',col:C.orange,level:0,max:5,desc:'+3 weapon damage'},growth:{name:'XP COMPILER',col:C.green,level:0,max:5,desc:'+10% XP gain'},luck:{name:'LUCKY DIE',col:C.yellow,level:0,max:5,desc:'+3% rare drop odds'},regen:{name:'NANO MEDKIT',col:C.pink,level:0,max:5,desc:'+0.4 HP per sec'},duration:{name:'TIME CRYSTAL',col:C.cyan,level:0,max:5,desc:'+12% projectile life'},pierce:{name:'PHASE CHIP',col:C.pink,level:0,max:5,desc:'+1 projectile pierce'},crit:{name:'CRIT CORE',col:C.orange,level:0,max:5,desc:'+5% critical chance'},velocity:{name:'VECTOR DRIVE',col:C.blue,level:0,max:5,desc:'+12% projectile speed'},radius:{name:'GIGA LENS',col:C.yellow,level:0,max:5,desc:'+10% attack size'}};
const armory=[
 ['fireball','FIREBALL','bolt',C.red,16,.82,122],['ice','FROST LANCE','bolt',C.blue,12,.5,178],['spark','SPARK ROD','fan',C.yellow,8,.42,170],['needle','NEEDLE GUN','bolt',C.white,7,.2,230],['shuriken','SHURIKEN','fan',C.green,11,.65,140],['flame','FLAME RING','pulse',C.orange,9,.6,0],['holy','HOLY RAIN','wave',C.cyan,14,1.5,122],['bomb','BOMB SATCHEL','wave',C.red,24,1.9,78],['laser','LASER BYTE','bolt',C.pink,18,.62,240],['fork','LIGHTNING FORK','fan',C.yellow,8,.8,190],
 ['saw','BUZZSAW','orbit',C.orange,15,1.7,0],['shield','SHIELD DRONE','orbit',C.blue,10,1.2,0],['mace','STAR MACE','axe',C.pink,22,1.55,83],['comet','COMET','bolt',C.white,28,1.35,112],['slime','SLIME SPLASH','wave',C.green,17,1.25,105],['bone','BONE TOSS','fan',C.white,14,.9,125],['rose','THORN ROSE','pulse',C.pink,11,.7,0],['void','VOID RING','pulse',C.cyan,16,1.1,0],['boomer','BOOMER CHIP','axe',C.yellow,18,1.05,110],['drill','DRILL SHOT','bolt',C.orange,20,.72,150],
 ['star','FALLING STAR','wave',C.yellow,19,1.35,98],['bubble','BUBBLE WAND','fan',C.blue,10,.5,118],['tooth','VAMPIRE TOOTH','bolt',C.red,15,.58,160],['mushroom','SPORE CLOUD','pulse',C.green,13,.78,0],['cross','CROSS BYTE','fan',C.white,18,1.15,145],['cannon','PIXEL CANNON','bolt',C.orange,35,1.7,100],['boombox','BASS BLASTER','wave',C.pink,21,1.45,92],['mirror','MIRROR ORB','orbit',C.cyan,14,1.35,0],['phoenix','PHOENIX FEATHER','fan',C.red,24,1.3,150],['rainbow','RAINBOW RAY','bolt',C.pink,26,.95,205]
];
for(const [key,name,mode,col,damage,cd,speed] of armory)weapons[key]={name,desc:'unlocked combat program',col,level:0,cd,t:0,damage,shots:1,speed,mode};
for(const [key,w] of Object.entries(weapons)){w.baseCd=w.cd;w.max=8;w.key=key}for(const [key,i] of Object.entries(items))i.key=key
const evo={wand:['haste','BYTESTORM WAND','spiral'],needle:['haste','NEEDLESTORM','rail'],aura:['hp','HEARTBREAK AURA','nova'],tooth:['hp','BLOOD BYTE','burst'],axe:['speed','EXECUTIONER AXE','cleave'],orb:['magnet','SINGULARITY DISK','orbit'],mirror:['magnet','INFINITE MIRROR','orbit'],shield:['armor','AEGIS ARRAY','orbit'],mace:['armor','STARBREAKER','cleave'],fireball:['power','HELLFIRE ENGINE','burst'],cannon:['power','RAIL CANNON','rail'],ice:['growth','ABSOLUTE ZERO','prism'],comet:['growth','APOCALYPSE COMET','meteor'],spark:['luck','JACKPOT VOLT','fork'],rainbow:['luck','PRISM JACKPOT','rainbow'],flame:['regen','PHOENIX FURNACE','nova'],rose:['regen','BLOOD ROSE','nova'],holy:['duration','ETERNAL RAIN','wave'],shuriken:['pierce','SHURIKEN STORM','fan'],drill:['pierce','WORLD DRILL','rail'],fork:['crit','THUNDER JUDGMENT','fork'],cross:['crit','CRUCIFIX CASCADE','cross'],slime:['velocity','ACID FLOOD','wave'],bubble:['velocity','BUBBLE BLITZ','fan'],bomb:['radius','DOOM BLOOM','wave'],star:['radius','GALAXY FALL','wave']};

function evoWeaponsForItem(itemKey){return Object.keys(evo).filter(k=>evo[k][0]===itemKey)}
function noteEvolutionDiscoveries(){if(!saved||!saved.evoDiscovered)return;let changed=false;for(const [weaponKey,[itemKey]] of Object.entries(evo))if(weapons[weaponKey]?.level>0&&items[itemKey]?.level>0){let k=`${weaponKey}:${itemKey}`;if(!saved.evoDiscovered[k]){saved.evoDiscovered[k]=1;changed=true}}if(changed)save()}
function discoveredPartnerText(type,key){if(type==='weapon'){let e=evo[key];return e&&saved.evoDiscovered?.[`${key}:${e[0]}`]?(items[e[0]]?.name||''):''}if(type==='item'){return evoWeaponsForItem(key).filter(w=>saved.evoDiscovered?.[`${w}:${key}`]).map(w=>weapons[w]?.name).filter(Boolean).join(' / ')}return ''}
const metaOptions=[['MAX HP +10','hp'],['DAMAGE +2','power'],['ATTACK HASTE +3%','haste'],['ARMOR +4%','armor'],['GEM MAGNET +5%','magnet'],['MOVE SPEED +1.5%','speed'],['RARE DROP +0.15%','luck'],['GREED +5% GOLD','greed'],['KNOWLEDGE +2.5% XP','knowledge'],['AREA SIZE +2%','radius'],['REROLLS +1','rerolls']];
let metaScroll=0,resetSaveArmedUntil=0,titleSaveOpen=false,titleSaveSelected=0;
const titleSaveActions=[['EXPORT SAVE','exportSave'],['IMPORT SAVE','importSave'],['RESET SAVE','resetSave']];
function metaEntries(){return metaOptions.map(v=>({type:'upgrade',data:v}))}
function ensureMetaVisible(){const visible=6,maxScroll=Math.max(0,metaEntries().length-visible);if(selected<metaScroll)metaScroll=selected;if(selected>=metaScroll+visible)metaScroll=selected-visible+1;metaScroll=Math.max(0,Math.min(maxScroll,metaScroll))}
const rerollTierCosts=[250,650,1400,2800,5000];
function metaCost(k){if(k==='rerolls')return rerollTierCosts[Math.min(saved.rerolls||0,4)]||5000;return Math.floor(12*(saved[k]+1)*(saved[k]+1))}

// ============================================================================
// MERGED FROM: src/modules/02-save-session.js
// ============================================================================
// Save/session subsystem.
// Owns run reset, persistent save load/save, and save import/export.

function reset(){bsClearBombThrowQueue();bsResetBossLockFlash();bsRecycleActivePoolArrays();player={x:0,y:0,r:7,hp:100,max:100,speed:72,magnet:42,magnetBoost:0,inv:0,flash:0,armor:0,growth:1,luck:0,regen:0,duration:1,pierce:0,crit:0,velocity:1,radius:1,face:1}; enemies=[];bullets=[];gems=[];particles=[];texts=[];rings=[];enemyShots=[];loot=[];time=0;spawn=0;level=1;xp=0;need=12;kills=0;shake=0;runScore=0;nextBoss=60;banner=0;selected=0;lootSpawn=rand(9,16);checkpointClock=0;stage=0;chestLeft=0;bossCallout=null;finalSummoned=false;rerollsLeft=saved?.rerolls||0;storeEliteSpawned=false;knifeEliteSpawned=false;bikeEliteSpawned=false;scooterEliteSpawned=false;for(const w of Object.values(weapons)){w.level=w.name==='MAGIC WAND'?1:0;w.t=0;w.shots=1;w.cd=w.baseCd;w.evolved=false}for(const i of Object.values(items))i.level=0;bsSyncWorldCamera192();lootSpawn=rand(8,15) }

const SAVE_VERSION=2;
const saveImportInput=document.querySelector('#save-import-file');
let saveImportOverlay=null;

const BS_CORRUPT_SAVE_BACKUP_KEY='byteSwarmCorruptBackupV1';
function bsBackupCorruptLocalSave(kind,raw,error){
 try{localStorage.setItem(BS_CORRUPT_SAVE_BACKUP_KEY,JSON.stringify({kind,raw:String(raw||'').slice(0,131072),error:String(error?.message||error||'Invalid JSON'),at:new Date().toISOString()}))}catch(_){}
}
function load(){
 const rawSave=localStorage.byteSwarm||'{}';try{saved=JSON.parse(rawSave)}catch(e){bsBackupCorruptLocalSave('meta',rawSave,e);localStorage.removeItem('byteSwarm');saved={}}
 const bsLegacyFxStrength=saved.fxStrength,bsPriorEffects=saved.effects;
 saved=Object.assign({saveVersion:SAVE_VERSION,coins:0,hp:0,power:0,luck:0,haste:0,armor:0,magnet:0,speed:0,greed:0,knowledge:0,radius:0,rerolls:0,bosses:0,best:0,maxKills:0,stageUnlock:1,sound:true,music:true,soundVolume:3,codedSfxVolume:25,musicVolume:10,effects:true,motionTrails:10,adaptiveAI:false,enemySpeedMode:1,devSettingsVisible:false,pixelSmooth:false,pixelSharpenScale:4,pixelSwarmScale:0,evoDiscovered:{},achievements:{},achievementStats:{}},saved);
 if(bsPriorEffects==null&&bsLegacyFxStrength!=null)saved.effects=Number(bsLegacyFxStrength)>0;
 saved.effects=saved.effects!==false;delete saved.fxStrength;
 saved.saveVersion=SAVE_VERSION;
 for(const k of ['hp','power','luck','haste','armor','magnet','speed','greed','knowledge','radius'])saved[k]=Math.max(0,Math.min(20,Math.floor(+saved[k]||0)));
 saved.rerolls=Math.max(0,Math.min(5,Math.floor(+saved.rerolls||0)));
 saved.stageUnlock=Math.max(1,Math.min(20,saved.stageUnlock||1));
 saved.soundVolume=Math.max(0,Math.min(10,Number.isFinite(+saved.soundVolume)?+saved.soundVolume:3));
 // Generated WebAudio cues need a separate trim because authored MP3s have very different perceived loudness.
 // 25 = 250% default; range 0..30 = 0..300%. GENERAL SFX controls authored MP3 SFX; CODED SFX is independent.
 saved.codedSfxVolume=Math.max(0,Math.min(30,Number.isFinite(+saved.codedSfxVolume)?+saved.codedSfxVolume:25));
 delete saved.weaponGemVolume;
 saved.musicVolume=Math.max(0,Math.min(10,Number.isFinite(+saved.musicVolume)?+saved.musicVolume:10));
 // Move only the untouched old 100/200/100 mix to the current approved 30/250/100 defaults.
 if(!saved.audioDefaults074Migrated){
  if(saved.soundVolume===10&&saved.codedSfxVolume===20&&saved.musicVolume===10){
   saved.soundVolume=3;saved.codedSfxVolume=25;saved.musicVolume=10;
  }
  saved.audioDefaults074Migrated=true
 }
 // v0.9.142: profiles still carrying the untouched 30/300/100 preset follow the
 // newly balanced coded-SFX default without disturbing any other custom mix.
 if(!saved.audioDefaults09142Migrated){
  if(saved.soundVolume===3&&saved.codedSfxVolume===30&&saved.musicVolume===10)saved.codedSfxVolume=25;
  saved.audioDefaults09142Migrated=true
 }
 // v0.9.121: fresh installs default to the approved crisp native preset: smoothing OFF, render scale 4X.
 // Existing profiles that already crossed the old migration keep the player's saved choice.
 if(!saved.pixelSmoothDefault0912Migrated){saved.pixelSmooth=false;saved.pixelSmoothDefault0912Migrated=true}
 saved.pixelSmooth=!!saved.pixelSmooth;
 if(!saved.pixelSharpenDefault0920Migrated){saved.pixelSharpenScale=4;saved.pixelSharpenDefault0920Migrated=true}
 saved.pixelSharpenScale=[0,2,3,4,8].includes(+saved.pixelSharpenScale)?+saved.pixelSharpenScale:4;
 // v0.9.121: fresh installs default SWARM SCALE OFF; existing migrated profiles keep their saved choice.
 if(!saved.pixelSwarmScaleDefault0960Migrated){saved.pixelSwarmScale=0;saved.pixelSwarmScaleDefault0960Migrated=true}
 saved.pixelSwarmScale=[0,1,2].includes(+saved.pixelSwarmScale)?+saved.pixelSwarmScale:0;
 saved.enemySpeedMode=Math.max(0,Math.min(2,Math.floor(Number.isFinite(+saved.enemySpeedMode)?+saved.enemySpeedMode:1)));
 saved.evoDiscovered=saved.evoDiscovered&&typeof saved.evoDiscovered==='object'?saved.evoDiscovered:{};
 hasCheckpoint=!!localStorage.byteSwarmRun;
 if(hasCheckpoint){let raw=localStorage.byteSwarmRun;try{let parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object')throw new Error('Checkpoint is not an object')}catch(e){bsBackupCorruptLocalSave('checkpoint',raw,e);localStorage.removeItem('byteSwarmRun');hasCheckpoint=false}}
}

function save(){saved.saveVersion=SAVE_VERSION;localStorage.byteSwarm=JSON.stringify(saved)}

function makeSavePayload(exportedAt=new Date().toISOString()){
 return{format:'BYTE-SWARM-SAVE',version:SAVE_VERSION,meta:{...saved,evoDiscovered:{...(saved.evoDiscovered||{})}},progress:{stageUnlock:saved.stageUnlock||1,selectedStage:stage||0,bosses:saved.bosses||0,best:saved.best||0,maxKills:saved.maxKills||0,evoDiscovered:{...(saved.evoDiscovered||{})}},checkpoint:localStorage.byteSwarmRun||null,exportedAt}
}
function exportSave(){
 save();
 const payload=makeSavePayload(),
       blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),
       a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=`byte-swarm-save-${new Date().toISOString().slice(0,10)}.json`;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 uiBlip()
}

function closeSaveImportOverlay(){
 if(!saveImportOverlay)return;
 saveImportOverlay.remove();
 saveImportOverlay=null;
 // Keep the persistent input available for desktop showPicker()/click().
 document.body.appendChild(saveImportInput);
 Object.assign(saveImportInput.style,{
  display:'none',position:'',inset:'',width:'',height:'',opacity:'',zIndex:'',cursor:'',pointerEvents:''
 })
}

function showSaveImportOverlay(){
 closeSaveImportOverlay();
 saveImportInput.value='';

 const overlay=document.createElement('div'),panel=document.createElement('div'),title=document.createElement('div'),help=document.createElement('div'),choose=document.createElement('div'),cancel=document.createElement('button');
 saveImportOverlay=overlay;

 overlay.className='bs-mech-overlay';panel.className='bs-mech-panel';title.className='bs-mech-title';choose.className='bs-mech-button';cancel.className='bs-mech-button';
 Object.assign(panel.style,{width:'min(420px,92vw)',padding:'20px',textAlign:'center'});
 Object.assign(title.style,{fontSize:'18px',marginBottom:'10px'});
 Object.assign(help.style,{fontSize:'12px',lineHeight:'1.45',color:'#b7c3df',marginBottom:'16px'});
 Object.assign(choose.style,{height:'54px',display:'flex',alignItems:'center',justifyContent:'center',borderColor:'var(--bs-gold)',color:'var(--bs-gold)',fontSize:'15px',marginBottom:'12px'});
 Object.assign(cancel.style,{width:'100%',height:'44px'});

 title.textContent='IMPORT BYTE SWARM SAVE';
 help.textContent='Choose an exported Byte Swarm .json save from Files / Downloads.';
 choose.textContent='CHOOSE SAVE FILE';
 cancel.type='button';cancel.textContent='CANCEL';
 cancel.addEventListener('click',()=>{closeSaveImportOverlay();uiBlip()});
 overlay.addEventListener('click',e=>{if(e.target===overlay){closeSaveImportOverlay();uiBlip()}});

 // iOS/Android are most reliable when the real <input type=file> receives the tap.
 // Put the transparent native input directly over the visible button instead of
 // programmatically clicking a display:none input from the canvas handler.
 choose.appendChild(saveImportInput);
 Object.assign(saveImportInput.style,{display:'block',position:'absolute',inset:'0',width:'100%',height:'100%',opacity:'0',zIndex:'2',cursor:'pointer',pointerEvents:'auto'});
 panel.append(title,help,choose,cancel);overlay.appendChild(panel);document.body.appendChild(overlay)
}

function importSave(){saveImportInput.value='';showSaveImportOverlay()}

function applyImportedSave(payload){
 if(!payload||payload.format!=='BYTE-SWARM-SAVE'||!payload.meta||typeof payload.meta!=='object')throw new Error('Not a Byte Swarm save');
 let incoming={...payload.meta};
 if(payload.progress&&typeof payload.progress==='object'){
  incoming.stageUnlock=Math.max(+incoming.stageUnlock||1,+payload.progress.stageUnlock||1);
  incoming.bosses=Math.max(+incoming.bosses||0,+payload.progress.bosses||0);
  incoming.best=Math.max(+incoming.best||0,+payload.progress.best||0);
  incoming.maxKills=Math.max(+incoming.maxKills||0,+payload.progress.maxKills||0);
  incoming.evoDiscovered={...(incoming.evoDiscovered||{}),...(payload.progress.evoDiscovered||{})}
 }
 if(payload.checkpoint){let parsed=JSON.parse(payload.checkpoint);if(!parsed||typeof parsed!=='object')throw new Error('Imported checkpoint is invalid')}
 localStorage.byteSwarm=JSON.stringify(incoming);
 if(payload.checkpoint)localStorage.byteSwarmRun=payload.checkpoint;else localStorage.removeItem('byteSwarmRun');
 load();
 // Later modular migration/settings functions already exist by the time a player can import.
 migrateSave();save();syncAudioVolumes();
 stage=Math.max(0,Math.min(saved.stageUnlock-1,+(payload.progress?.selectedStage??0)||0));
 selected=0;metaScroll=0;titleSaveOpen=false;
 closeSaveImportOverlay();
 uiBlip()
}

function hardReloadAfterSaveReset(){
 // Reset is intentionally a full runtime restart. Reinitializing only localStorage while
 // dozens of modular systems keep references/timers alive can leave the title UI stale,
 // audio running, or input state wedged until the app is reopened.
 bsStopBgm(true);if(audio?.state==='running')audio.suspend();
 closeSaveImportOverlay();

 if(location.protocol==='http:'||location.protocol==='https:'){
  const u=new URL(location.href);
  if(navigator.onLine!==false){
   try{sessionStorage.setItem('byteSwarmFreshLaunch','1')}catch(_){}
   u.searchParams.set('_bs',Date.now())
  }else{
   // Resetting save data offline must not invent a never-cached module URL.
   // The last-good boot token intentionally survives save reset because it is runtime cache metadata, not player progress.
   let lastGood='';try{lastGood=localStorage.getItem('byteSwarmLastGoodModuleTokenV1')||''}catch(_){}
   if(lastGood)u.searchParams.set('_bs',lastGood);else u.searchParams.delete('_bs')
  }
  location.replace(u.href)
 }else location.reload()
}

function resetAllSave(){
 localStorage.removeItem('byteSwarm');
 localStorage.removeItem('byteSwarmRun');
 hasCheckpoint=false;stage=0;selected=0;metaScroll=0;titleSaveOpen=false;resetSaveArmedUntil=0;
 hardReloadAfterSaveReset()
}

saveImportInput.addEventListener('change',async e=>{
 const f=e.target.files?.[0];
 if(!f){closeSaveImportOverlay();return}
 try{applyImportedSave(JSON.parse(await f.text()))}
 catch(err){console.error(err);closeSaveImportOverlay();alert('That file is not a valid Byte Swarm save.')}
});

function rand(a,b){return a+Math.random()*(b-a)}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function coinPickupValue(){return 2+Math.floor((time||0)/180)}
function coinGain(n){return Math.max(1,Math.round(n*(1+saved.greed*.05)))}

// ============================================================================
// MERGED FROM: src/modules/03-input-touch.js
// ============================================================================
// Unified input: event capture, per-frame sampling, simultaneous movement and screen actions.
const keys={},pressed={},padState={},touch={id:null,x:0,y:0,ox:0,oy:0};
let cursorTimer=0,autoFullscreenAsked=!!window.__byteSwarmFullscreenRequested,activePadIndex=null,activeInput='mouse';

// Byte Swarm modular extraction: original lines 156-324.
// cursor, gamepad, touch, pointer and menu hit-routing primitives.

function showCursor(){c.style.cursor='';clearTimeout(cursorTimer);cursorTimer=setTimeout(hideCursor,5000)}
function hideCursor(){clearTimeout(cursorTimer);c.style.cursor='none'}
function bsReleaseTouchNavigation192(reason){
 if(touch.id===null)return;
 const previousId=touch.id;touch.id=null;touch.x=touch.y=touch.ox=touch.oy=0;
 if(c.hasPointerCapture?.(previousId))c.releasePointerCapture(previousId);
 bsGamepadDiagPush('touch-navigation-released',{reason,previousId})
}

function bsGamepadSignal(p){return !!p&&p.connected&&(Array.from(p.buttons||[]).some(b=>b?.pressed||b?.value>.2)||Array.from(p.axes||[]).some(a=>Math.abs(a||0)>.2))}
const bsGamepadPoll186={inFrame:false,observedProvider:null,
 stats:{providerPolls:0,browserPolls:0,nativePolls:0,noControllerSkips:0,frameProviderReuses:0,frameSelectionReuses:0,observationPasses:0,invalidations:0,lastProbeAt:null,lastConnectedCount:0,firstConnectedAtMs:null,firstSignalAtMs:null}};
function bsBeginInputFrame186(){bsGamepadPoll186.inFrame=true;}
function bsEndInputFrame186(){bsGamepadPoll186.inFrame=false;}
function bsInvalidateGamepads186(){bsGamepadPoll186.stats.invalidations++}
function bsInputPollingSnapshot186(){return{...bsGamepadPoll186.stats,discoveryIntervalMs:0,frameActive:bsGamepadPoll186.inFrame,cachePolicy:'one-snapshot-per-frame',note:'All devices are sampled every frame by the unified input module, independent of scene, focus, loading and last-used device. Physical events are buffered until that frame; first API signal timing is not physical latency.'}}
function bsReadGamepadProvider186(){
 const desktop=typeof window==='object'?window.ByteSwarmDesktop:null;
 if(desktop?.isNativeInputAvailable?.()){
  let pads=[];try{pads=Array.from(desktop.getGamepads?.()||[]).filter(p=>p&&p.connected)}catch(error){pads=[];bsRuntime.fatal('input:provider',error)}
  let raw=[];for(const pad of pads)raw[pad.index??raw.length]=pad;
  return{source:'electron-native-xinput',supported:true,raw,pads}
 }
 let supported=typeof navigator.getGamepads==='function',raw=null;try{raw=supported?navigator.getGamepads():null}catch(error){bsRuntime.fatal('input:provider',error)}
 raw=raw?Array.from(raw):[];
 return{source:'browser-gamepad-api',supported,raw,pads:raw.filter(p=>p&&p.connected)}
}
function bsGamepadProvider(){
 const s=bsGamepadPoll186;
 // The frame sampler reads the current provider; consumers use its copied snapshot.
 const now=typeof performance==='object'?performance.now():Date.now();
 const provider=bsReadGamepadProvider186();
 s.stats.providerPolls++;s.stats[provider.source==='electron-native-xinput'?'nativePolls':'browserPolls']++;s.stats.lastProbeAt=now;s.stats.lastConnectedCount=provider.pads.length;
 if(provider.pads.length&&s.stats.firstConnectedAtMs===null)s.stats.firstConnectedAtMs=now;
 if(s.stats.firstSignalAtMs===null&&provider.pads.some(bsGamepadSignal))s.stats.firstSignalAtMs=now;
 return provider
}
// Error reports inspect the already sampled device; no extra provider reads.
function bsGamepadDiagPush(){}
function bsControllerDiagnostics(){const p=bsInput199.pad;return{activeInput,selectedIndex:activePadIndex,connected:!!p,providerPolls:bsGamepadPoll186.stats.providerPolls,device:p?{id:p.id,mapping:p.mapping}:null}}

// Keep action buttons edge-triggered across scenes, but re-arm menu directions.
// Never wait for stick neutral, an announcement, or an audio promise to route input.
const BS_PAD_ACTIONS190=[[0,'Enter'],[1,'p'],[4,'Enter'],[6,'p'],[8,'m'],[9,'p'],[11,'o']];
const BS_PAD_DIRECTIONS190=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const bsPadTransitions190={scene:null,busy:null};
function bsPadTransition190(){
 const current=scene,busy=!!bsAssetLoadBusy,s=bsPadTransitions190;
 if(s.scene!==current||s.busy!==busy){s.scene=current;s.busy=busy;for(const name of BS_PAD_DIRECTIONS190){padState[name]=false;padState[name+'Next']=0}}
 return current;
}

function touchPoint(e){let q=e.touches?.[0]||e.changedTouches?.[0]||e,r=c.getBoundingClientRect(),sx=W/r.width,sy=H/r.height;return{x:(q.clientX-r.left)*sx,y:(q.clientY-r.top)*sy}
}
function touchId(e){return e.pointerId??e.touches?.[0]?.identifier??e.changedTouches?.[0]?.identifier??1
}
function hitRect(p,x,y,w,h){return p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h
}
function canvasCssRect(){
 return c.getBoundingClientRect()

}
const bsMouseNav={cursorX:W/2,cursorY:H/2,hasCursor:false,down:false,pointerId:null,downAt:0,downX:0,downY:0,dragged:false,targetActive:false,targetX:0,targetY:0};
function bsMouseSetCursor(p){bsMouseNav.cursorX=p.x;bsMouseNav.cursorY=p.y;bsMouseNav.hasCursor=true
}
function bsMouseCancelNavigation(){bsMouseNav.down=false;bsMouseNav.pointerId=null;bsMouseNav.targetActive=false;bsMouseNav.dragged=false
}
function bsMouseMovementVector(){
 if(scene!=='play'||!player)return{x:0,y:0};
 let tx,ty;
 if(bsMouseNav.down){tx=camX+bsMouseNav.cursorX;ty=camY+bsMouseNav.cursorY}
 else if(bsMouseNav.targetActive){tx=bsMouseNav.targetX;ty=bsMouseNav.targetY}
 else return{x:0,y:0};
 let dx=tx-player.x,dy=ty-player.y,q=Math.hypot(dx,dy),arrival=Math.max(3,(+player.r||7)*.6);
 if(q<=arrival){if(!bsMouseNav.down)bsMouseNav.targetActive=false;return{x:0,y:0}}
 return{x:dx/q,y:dy/q}

}
function bsMouseFacingVector(){
 if(scene!=='play'||!player||!bsMouseNav.hasCursor)return{x:0,y:0};
 let dx=camX+bsMouseNav.cursorX-player.x,dy=camY+bsMouseNav.cursorY-player.y,q=Math.hypot(dx,dy);
 return q>.001?{x:dx/q,y:dy/q}:{x:0,y:0}

}
const BS_SCROLLABLE_SAFE_SCENES=new Set(['settings','devsettings','evolutions','meta','pause','controls','tips','achievements','characters']);
function bsSafeUiScroll166(dir){
 dir=dir<0?-1:1;
 if(scene==='settings'){
  const rows=settingsRows(),vis=7;settingsSel=clamp(settingsSel+dir,0,Math.max(0,rows.length-1));settingsScroll=clamp(settingsScroll+dir,0,Math.max(0,rows.length-vis));ensureSettingsVisible()
 }else if(scene==='devsettings'){
  const rows=devRows(),vis=7;devSettingsSel=clamp(devSettingsSel+dir,0,Math.max(0,rows.length-1));devSettingsScroll=clamp(devSettingsScroll+dir,0,Math.max(0,rows.length-vis));ensureDevVisible()
 }else if(scene==='evolutions'){
  const groups=Object.keys(items).map(ik=>({item:ik,weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)})).filter(g=>g.weapons.length);evoScrollRow=clamp(evoScrollRow+dir,0,Math.max(0,groups.length-4))
 }else if(scene==='meta'){
  const rows=metaEntries(),vis=6;selected=clamp(selected+dir,0,Math.max(0,rows.length-1));metaScroll=clamp(metaScroll+dir,0,Math.max(0,rows.length-vis));ensureMetaVisible()
 }else if(scene==='pause')pauseMenuSel=clamp(pauseMenuSel+dir,0,3);
 else if(scene==='tips')bsTipsPage213=clamp(bsTipsPage213+dir,0,BS_TIPS213.length-1);
 else if(scene==='controls')bsControlsScroll144=clamp(bsControlsScroll144+dir,0,Math.max(0,bsControlsLines144().length-9));
 else if(scene==='achievements'){achievementSel=clamp(achievementSel+dir,0,Math.max(0,BS_ACHIEVEMENTS.length-1));ensureAchievementVisible()}
 else if(scene==='characters')characterMenuSel=clamp(characterMenuSel+dir,0,Math.max(0,bsCharacterPetEntryCount()-1));
 else return false;
 uiBlip();return true
}
let bsUiDrag166=null,bsUiDragSuppress166=0;
function bsUiDragStart166(id,y){if(BS_SCROLLABLE_SAFE_SCENES.has(scene))bsUiDrag166={id,y,last:y,travel:0,scene}}
function bsUiDragMove166(id,y,e){
 const d=bsUiDrag166;if(!d||d.id!==id||d.scene!==scene)return;
 const dy=d.last-y;d.last=y;d.travel+=dy;
 if(Math.abs(y-d.y)<9&&Math.abs(d.travel)<12)return;
 e.preventDefault();e.stopImmediatePropagation();bsUiDragSuppress166=performance.now()+350;
 while(Math.abs(d.travel)>=12){bsScrollInput199(d.travel>0?1:-1);d.travel+=d.travel>0?-12:12}
}
function bsUiDragEnd166(id,e){
 const d=bsUiDrag166;if(d&&d.id===id){if(performance.now()<bsUiDragSuppress166){e.preventDefault();e.stopImmediatePropagation()}bsUiDrag166=null}
 else if(performance.now()<bsUiDragSuppress166){e.preventDefault();e.stopImmediatePropagation()}
}
const bsInput199={installed:false,frames:0,inFrame:false,pad:null,pending:new Set(),keyEvents:[],pointerEvents:[],held:new Map(),pointers:new Map(),lastScene:null,mouseButtons:0,keyboard:{x:0,y:0},controller:{x:0,y:0},pointer:{x:0,y:0}};
function activateController(){activeInput='controller'}
function bsFocusGame199(){
 if(document.hidden||document.hasFocus?.()===false)return;
 if(document.activeElement!==document.body&&document.activeElement!==c)return;
 if(typeof bsCloudOverlay!=='undefined'&&bsCloudOverlay)return;
 c.tabIndex=-1;c.focus?.({preventScroll:true});
}
function bsReleaseAllInput199(){
 bsInput199.held.clear();bsInput199.keyEvents.length=0;bsInput199.pointerEvents.length=0;bsInput199.pointers.clear();bsInput199.pending.clear();
 for(const k in keys)keys[k]=false;for(const k in pressed)pressed[k]=false;
 bsReleaseTouchNavigation192('document-release');bsMouseCancelNavigation();
 bsInput199.mouseButtons=0;
}
function bsCanonicalKey199(e){
 if(e.key==='Escape')return 'p';
 const action=bsMappedAction168(e.code);return action?BS_BINDING_CANONICAL_168[action]:(e.key.length===1?e.key.toLowerCase():e.key);
}
function bsKeyboardEvent199(e,down){
 // Keyup always releases the original physical key, even after focus or a binding changes.
 if(down&&bsEditableTarget168(e.target))return;
 if(down&&(e.ctrlKey||e.metaKey||e.altKey))return;
 bsInput199.keyEvents.push({code:e.code||e.key,key:e.key,down,repeat:e.repeat});
 if(down){activeInput='keyboard';wakeAudio();if(e.key!=='Escape')autoFullscreenOnce()}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter','Backspace','Escape'].includes(e.key)||bsMappedAction168(e.code))e.preventDefault();
}
function touchRunKey(key){if(bsInput199.inFrame)pressed[key]=true;else bsInput199.pending.add(key)}
function touchConfirmNow(){touchRunKey('Enter')}
function touchSceneConfirmKey(){touchConfirmNow();return true}
function touchSceneBackKey(){touchRunKey('p');return true}
function touchMenuNavKey(dir){touchRunKey(dir<0?'ArrowUp':'ArrowDown');return true}
function bsReadController199(){
 const provider=bsGamepadProvider(),pads=provider.pads;
 bsGamepadPoll186.stats.observationPasses++;
 const current=pads.find(p=>p.index===activePadIndex),p=(current&&bsGamepadSignal(current)?current:pads.find(bsGamepadSignal))||current||pads[0]||null;
 if(!p){bsInput199.pad=null;return null}
 // Copy values, rather than retain a browser-owned mutable object between consumers.
 return bsInput199.pad={index:p.index,id:p.id,mapping:p.mapping,connected:true,timestamp:p.timestamp,axes:Array.from(p.axes||[]),buttons:Array.from(p.buttons||[],b=>({pressed:!!b.pressed,value:+b.value||0,touched:!!b.touched}))};
}
function gamepad(){return bsInput199.pad}
function bsPadVector199(p){
 if(!p)return{x:0,y:0};
 const axis=i=>Math.abs(p.axes[i]||0)>.18?p.axes[i]:0,lx=axis(0),ly=axis(1),rx=axis(2),ry=axis(3);
 let x=Math.abs(rx)>Math.abs(lx)?rx:lx,y=Math.abs(ry)>Math.abs(ly)?ry:ly;
 if(p.buttons[14]?.pressed)x=-1;if(p.buttons[15]?.pressed)x=1;if(p.buttons[12]?.pressed)y=-1;if(p.buttons[13]?.pressed)y=1;return{x,y};
}
function padVector(){return {...bsInput199.controller}}
function bsMovementVector199(){
 const a=bsInput199.keyboard,b=bsInput199.controller,d=bsInput199.pointer;
 return{x:a.x+b.x+d.x,y:a.y+b.y+d.y};
}
function bsDashInputVector128(){
 if(!player)return{x:0,y:0};let v=bsMovementVector199(),q=bsPlayerStatusInput(v.x,v.y),len=Math.hypot(q.x,q.y);
 if(len>.08)return{x:q.x/len,y:q.y/len};
 const aim=bsMouseFacingVector();if(Math.hypot(aim.x,aim.y)>.08)return aim;
 const mx=+player.bsLastMoveX||0,my=+player.bsLastMoveY||0,m=Math.hypot(mx,my);
 return m>.001?{x:mx/m,y:my/m}:{x:player.face<0?-1:1,y:0};
}
function bsSampleMovement199(){
 bsInput199.keyboard={x:(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),y:(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)};
 bsInput199.controller=bsPadVector199(bsInput199.pad);
 const mouse=bsMouseMovementVector(),x=touch.id===null?0:(touch.x-touch.ox)/28,y=touch.id===null?0:(touch.y-touch.oy)/28;
 bsInput199.pointer={x:x+mouse.x,y:y+mouse.y};
}
function pollPad(){
 bsInput199.inFrame=true;bsInput199.frames++;
 try{
  const p=bsReadController199(),now=performance.now();bsPadTransition190(p,now);
  if(bsInput199.lastScene!==scene){bsInput199.lastScene=scene;bsUiDrag166=null;bsUiDragSuppress166=0}
  for(const e of bsInput199.keyEvents.splice(0)){
   if(!e.down){bsInput199.held.delete(e.code);continue}
   if(scene==='keybinds'&&bsKeybindCapture168){if(e.code==='Escape')bsKeybindCapture168=null;else if(!/^(Shift|Control|Alt|Meta)/.test(e.code))bsAssignBinding168(bsKeybindCapture168,e.code);continue}
   const key=bsCanonicalKey199(e);if(!bsInput199.held.has(e.code)||e.repeat)pressed[key]=true;bsInput199.held.set(e.code,key);
  }
  for(const k in keys)keys[k]=false;for(const key of bsInput199.held.values())keys[key]=true;
  for(const key of bsInput199.pending)pressed[key]=true;bsInput199.pending.clear();
  if(activePadIndex!==(p?.index??null)){
   bsGamepadDiagPush(p?'selection-changed':'selection-cleared',{previousIndex:activePadIndex,newIndex:p?.index??null,reason:p?'current-provider':'no-connected-gamepads'});
   activePadIndex=p?.index??null;for(const k in padState)delete padState[k];
  }
  if(p){
   if(bsGamepadSignal(p)){
    activateController();
    // Restore the pre-performance input lifecycle. Browser/controller activity
    // gets the same wake path as keyboard/touch, without bypassing media backoff.
    // Polling and movement remain independent of whether unlocking succeeds.
    try{wakeAudio(false)}catch(error){bsRuntime.fatal('input:controller-wake',error)}
    if(p.buttons.some(b=>b.pressed||b.value>.2))autoFullscreenOnce();
   }
   for(const [button,key]of BS_PAD_ACTIONS190){const down=!!p.buttons[button]?.pressed;if(down&&!padState[button])pressed[key]=true;padState[button]=down}
   const v=bsPadVector199(p),directions=[v.y<-.55,v.y>.55,v.x<-.55,v.x>.55];
   for(let i=0;i<4;i++){const key=BS_PAD_DIRECTIONS190[i],down=directions[i],fresh=down&&!padState[key];if(down&&(fresh||now>=(padState[key+'Next']||0))){pressed[key]=true;padState[key+'Next']=now+(fresh?320:120)}padState[key]=down}
  }
  for(const event of bsInput199.pointerEvents.splice(0)){const before=scene;bsRoutePointer199(event);if(scene!==before)for(const key in pressed)pressed[key]=false}
  bsSampleMovement199();
 }finally{bsInput199.inFrame=false}
}
function bsNativePointer199(e){
 const p=touchPoint(e),kind=e.pointerType||'mouse';
 if(kind==='mouse'&&['pointermove','pointerdown'].includes(e.type)){showCursor();bsMouseSetCursor(p)}
 // Capture browser state now; gameplay and menus consume it at the next frame.
 bsInput199.pointerEvents.push({type:e.type,id:e.pointerId,kind,button:e.button,buttons:e.buttons,primary:e.isPrimary!==false,x:p.x,y:p.y,at:performance.now()});
 if(e.type==='pointerdown'){activeInput=kind==='mouse'?'mouse':'touch';bsFocusGame199();wakeAudio();autoFullscreenOnce();try{c.setPointerCapture?.(e.pointerId)}catch(_){}}
 e.preventDefault();
}
function bsRoutePointer199(e){
 if(e.type==='wheel'){bsScrollInput199(e.direction);return}
 const p={x:e.x,y:e.y},fake={pointerType:e.kind,preventDefault(){},stopImmediatePropagation(){this.stopped=true}};
 if(e.kind==='mouse'){
  const previous=bsInput199.mouseButtons;bsInput199.mouseButtons=e.buttons||0;
  if(scene==='play'&&(e.buttons&2)&&!(previous&2))pressed.Enter=true;
  if(e.type==='pointermove'&&(previous&1)&&!(e.buttons&1)&&touch.id===e.id){bsReleaseTouchNavigation192('left-button-release');bsInput199.pointers.delete(e.id)}
 }
 if(e.type==='pointerdown'){
  bsInput199.pointers.set(e.id,{...e,scene,dragged:false});
  bsMouseSetCursor(p);
  if(scene==='play'){
   if(bsGameplayHudPointerDown145(fake,p)){if(scene!=='play')bsReleaseTouchNavigation192('pause-button');return}
   if(e.button===2){pressed.Enter=true;return}
   if(touch.id!==null){if(touch.id!==e.id&&Math.hypot(touch.x-touch.ox,touch.y-touch.oy)>28*.08)pressed.Enter=true;return}
   bsMouseCancelNavigation();touch.id=e.id;touch.ox=touch.x=p.x;touch.oy=touch.y=p.y;
  }else if(e.primary){bsUiDragStart166(e.id,p.y);touchTapScene(p)}
 }else if(e.type==='pointermove'){
  const held=bsInput199.pointers.get(e.id);if(!held)return;
  if(Math.hypot(p.x-held.x,p.y-held.y)>=4)held.dragged=true;
  bsMouseSetCursor(p);
  if(held.scene===scene&&BS_SCROLLABLE_SAFE_SCENES.has(scene))bsUiDragMove166(e.id,p.y,fake);
  if(touch.id===e.id){let dx=p.x-touch.ox,dy=p.y-touch.oy,q=Math.hypot(dx,dy),scale=q>28?28/q:1;touch.x=touch.ox+dx*scale;touch.y=touch.oy+dy*scale}
 }else{
  const held=bsInput199.pointers.get(e.id);bsInput199.pointers.delete(e.id);bsUiDragEnd166(e.id,fake);
  if(touch.id===e.id){bsReleaseTouchNavigation192('pointer-release');if(e.type==='pointerup'&&held?.kind==='mouse'&&!held.dragged&&held.scene==='play'&&scene==='play'&&e.at-held.at<220){bsMouseNav.targetX=camX+p.x;bsMouseNav.targetY=camY+p.y;bsMouseNav.targetActive=true}}
 }
}
function bsScrollInput199(dir){
 if(scene==='keybinds'){bsKeybindSel168=clamp(bsKeybindSel168+dir,0,BS_BINDING_KEYS_168.length);bsKeybindScroll168=clamp(bsKeybindScroll168+dir,0,Math.max(0,BS_BINDING_KEYS_168.length+1-7));uiBlip()}
 else if(scene==='accessibility'){bsAccessibilitySel168=clamp(bsAccessibilitySel168+dir,0,3);uiBlip()}
 else if(scene==='runhistory'){bsRunHistoryScroll168=clamp(bsRunHistoryScroll168+dir,0,Math.max(0,(saved.runHistory||[]).length-6));uiBlip()}
 else bsSafeUiScroll166(dir);
}
function bsInstallNativeInput199(){
 for(const type of ['keydown','keyup'])addEventListener(type,bsRuntime.profileCallback('event:'+type,e=>bsKeyboardEvent199(e,type==='keydown')),true);
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])c.addEventListener(type,bsRuntime.profileCallback('event:'+type,bsNativePointer199),{passive:false});
 c.addEventListener('lostpointercapture',e=>{if(bsInput199.pointers.has(e.pointerId))bsInput199.pointerEvents.push({type:'pointercancel',id:e.pointerId,x:0,y:0,at:performance.now()})});
 c.addEventListener('contextmenu',e=>e.preventDefault());
 c.addEventListener('wheel',bsRuntime.profileCallback('event:wheel',e=>{if(!e.deltaY)return;showCursor();e.preventDefault();bsInput199.pointerEvents.push({type:'wheel',direction:e.deltaY>0?1:-1})}),{passive:false});
 window.ByteSwarmInput={snapshot:()=>({frames:bsInput199.frames,keyboard:{...bsInput199.keyboard},controller:{...bsInput199.controller},pointer:{...bsInput199.pointer},movement:bsMovementVector199(),heldKeys:[...bsInput199.held.keys()],pointers:bsInput199.pointers.size,connected:!!bsInput199.pad}),clear:bsReleaseAllInput199};
}
function bsCloudBindActivate(b,fn){
 // Native buttons produce one click for mouse, touch, keyboard or controller.
 // Keep browser-permission actions inside the real click gesture.
 b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();wakeAudio();fn()});
}
function bsBindCloudFocus199(b){b.addEventListener('pointerenter',()=>{const i=bsCloudEnabledButtons().indexOf(b);if(i>=0){bsCloudFocusIndex=i;bsCloudFocusAction=b.dataset.bsCloudAction||null;bsCloudPaintFocus()}})}
function bsBindDeveloperButton199(b,fn){b.addEventListener('click',e=>{e.preventDefault();fn();bsBossTestClearInput()})}
function bsBossTestClearInput(){bsInput199.pending.clear();for(const key in pressed)pressed[key]=false}
function touchTapScene(p){
 if(bsBossTestSession){bsGameplayHudPointerDown145({preventDefault(){}},p);return}
 if(bsCloudOverlay||bsAssetLoadBusy||!bsStudioIntroDone)return;
 switch(scene){
  case 'title':return titleHitTest(p);
  case 'characters':return characterMenuTouchHit(p);
  case 'pause':return pauseTouchHit(p);
  case 'settings':return settingsTouchHit(p);
  case 'devsettings':return devSettingsTouchHit(p);
  case 'evolutions':return evolutionsTouchHit(p);
  case 'meta':return touchMetaHit(p);
  case 'achievements':return achievementTouchHit(p);
  case 'level':case 'chest':return bsMechChoiceHit(p);
  case 'dead':case 'victory':return bsEndRunTouchHit128(p);
  case 'tutorial':if(bsTutorial154SkipArmed&&hitRect(p,BS_TUTORIAL148_SKIP.x,BS_TUTORIAL148_SKIP.y,BS_TUTORIAL148_SKIP.w,BS_TUTORIAL148_SKIP.h))bsTutorial148Finish();return;
  case 'tips':if(hitRect(p,60,237,105,23))bsTipsPage213=Math.max(0,bsTipsPage213-1);else if(hitRect(p,187,237,106,23)){scene='settings';uiBlip()}else if(hitRect(p,315,237,105,23))bsTipsPage213=Math.min(BS_TIPS213.length-1,bsTipsPage213+1);return;
  case 'controls':if(bsControlsScroll144===0&&hitRect(p,48,47,384,22)){bsSetJoystick208((p.x-62)/356*100);return}if(hitRect(p,60,237,105,23))bsControlsScroll144=Math.max(0,bsControlsScroll144-1);else if(hitRect(p,187,237,106,23)){scene='settings';uiBlip()}else if(hitRect(p,315,237,105,23))bsControlsScroll144=Math.min(Math.max(0,bsControlsLines144().length-9),bsControlsScroll144+1);return;
  default:return bsPointerReleaseScreen199(p);
 }
}
function bsEndRunTouchHit128(p){
 bsSyncEndRunScene128();
 if(scene==='victory'&&hitRect(p,120,212,240,20)){bsReturnToTitle128();return true}
 if(scene==='dead'){
  if(hitRect(p,120,207,240,18)){bsEndRunSelection128=0;touchRunKey('Enter');return true}
  if(hitRect(p,120,230,240,18)){bsReturnToTitle128();return true}
 }return false;
}
function input(){
 
 const before=scene,confirm=!!(pressed.Enter||pressed[' ']),back=!!pressed.p;bsSyncEndRunScene128();
 try{
  if(bsBossTestSession)return bsInputBossTest199();
  // Routing actions to a loading screen or modal does not stop device sampling.
  if(bsAssetLoadBusy||!bsStudioIntroDone)return;
  if(bsCloudOverlay)return bsInputCloud199();
  switch(scene){
   case 'title':if((pressed.g||pressed.o)&&saved.ngPlusUnlocked)bsToggleNgPlus();return bsInputTitle199();
   case 'play':if(pressed.p){bsStopBgm(false);checkpoint();pauseMenuSel=0;scene='pause';return}if(confirm)bsTryDash128();if(pressed.f)enterFullscreen();if(pressed.n){saved.music=saved.music===false;save();syncAudioVolumes()}return;
   case 'pause':return bsInputPause199();
   case 'settings':case 'devsettings':return bsInputSettings199();
   case 'evolutions':return bsInputEvolutions199();
   case 'level':case 'chest':return bsInputChoices199();
   case 'characters':return bsInputCharacters199();
   case 'meta':return bsInputMeta199();
   case 'dead':case 'victory':return bsInputEnd199();
   case 'achievements':return bsInputAchievements199();
   case 'tips':if(pressed.p){scene='settings';uiBlip()}else if(pressed.ArrowRight||pressed.ArrowDown||pressed.d||pressed.s)bsTipsPage213=Math.min(BS_TIPS213.length-1,bsTipsPage213+1);else if(pressed.ArrowLeft||pressed.ArrowUp||pressed.a||pressed.w)bsTipsPage213=Math.max(0,bsTipsPage213-1);return;
   case 'controls':return bsInputControls199();
   case 'tutorial':return bsInputTutorial199();
   case 'keybinds':case 'accessibility':case 'runhistory':return bsInputRelease199();
  }
 }finally{
  for(const k in pressed)pressed[k]=false;
  if(before==='play'&&scene==='pause')bsPlaySfx('pause',.82,180);else if(before==='pause'&&scene==='play'&&back)bsPlaySfx('pause',.72,180);
  if(confirm&&['title','characters','pause','settings','devsettings','evolutions','meta','level','chest'].includes(before))bsPlaySfx('uiConfirm',.60,70);
  if(back&&['characters','settings','devsettings','evolutions','meta'].includes(before))bsPlaySfx('uiBack',.65,80);
 }
}

function bsInputTitle199(){
  let ok=pressed.Enter||pressed[' '],up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s,left=pressed.ArrowLeft||pressed.a,right=pressed.ArrowRight||pressed.d,items=titleMenuItems();
  if(titleSaveOpen){if(up)titleSaveSelected=(titleSaveSelected+titleSaveActions.length-1)%titleSaveActions.length;if(down)titleSaveSelected=(titleSaveSelected+1)%titleSaveActions.length;if(ok){let key=titleSaveActions[titleSaveSelected][1];titleSaveExecuteAction(key)}if(pressed.p)titleSaveOpen=false}
  else{selected=clamp(selected,0,items.length-1);if(up){selected=(selected+items.length-1)%items.length;uiBlip()}if(down){selected=(selected+1)%items.length;uiBlip()}if(selected===0&&(left||right)){stage=(stage+(right?1:-1)+saved.stageUnlock)%saved.stageUnlock;uiBlip()}if(ok)titleAction()}
  pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.ArrowLeft=pressed.ArrowRight=pressed.w=pressed.a=pressed.s=pressed.d=pressed.p=false;return;
 
}
function bsPauseActivate270(index=pauseMenuSel){
 index=clamp(index|0,0,3);
 pauseMenuSel=index;
 if(index===0){
  scene='play';
  bsRuntime.diagnostics?.sample?.('pause:resume270',{input:activeInput||'unknown',scene});
  return true
 }
 if(index===1){evoScrollRow=0;scene='evolutions';return true}
 if(index===2){scene='settings';settingsSel=0;return true}
 scene='title';selected=hasCheckpoint?1:0;return true
}
function bsInputPause199(){
    const ok=pressed.Enter||pressed[' '],up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s;
    if(up)pauseMenuSel=(pauseMenuSel+3)%4;
    if(down)pauseMenuSel=(pauseMenuSel+1)%4;
    if(pressed.o){evoScrollRow=0;scene='evolutions';pressed.o=false;return}
    if(ok)bsPauseActivate270(pauseMenuSel);
    if(pressed.p)bsPauseActivate270(0);
    pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.w=pressed.s=pressed.p=false;
    return
  
}
function bsInputEvolutions199(){
    const up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s;
    const groups=Object.keys(items).map(ik=>({item:ik,weapons:Object.keys(evo).filter(wk=>evo[wk][0]===ik)})).filter(g=>g.weapons.length);
    const maxScroll=Math.max(0,groups.length-4);
    if(up)evoScrollRow=Math.max(0,evoScrollRow-1);
    if(down)evoScrollRow=Math.min(maxScroll,evoScrollRow+1);
    if(pressed.p||pressed.o||pressed.e){scene='pause';pauseMenuSel=1}
    pressed.ArrowUp=pressed.ArrowDown=pressed.w=pressed.s=pressed.p=pressed.o=pressed.e=false;
    return
  
}
function bsInputSettings199(){
 if(scene==='settings'){
  const rows=settingsRows(),ok=pressed.Enter||pressed[' '],up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s,left=pressed.ArrowLeft||pressed.a,right=pressed.ArrowRight||pressed.d;
  if(up) settingsSel=(settingsSel+rows.length-1)%rows.length;
  if(down) settingsSel=(settingsSel+1)%rows.length;
  ensureSettingsVisible();
  const row=rows[settingsSel];
  if(left||right){ if(row.type==='rangeSaved'||row.type==='cycle') applyDevRowAdjust(row,right?1:-1); }
  if(ok) confirmSettingsRow(row);
  if(pressed.p){ scene='pause'; pauseMenuSel=2; }
  pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.ArrowLeft=pressed.ArrowRight=pressed.w=pressed.a=pressed.s=pressed.d=pressed.p=false;
  return;
 }
 if(scene==='devsettings'){
  const rows=devRows(), ok=pressed.Enter||pressed[' '], up=pressed.ArrowUp||pressed.w, down=pressed.ArrowDown||pressed.s, left=pressed.ArrowLeft||pressed.a, right=pressed.ArrowRight||pressed.d;
  if(up) devSettingsSel=(devSettingsSel+rows.length-1)%rows.length;
  if(down) devSettingsSel=(devSettingsSel+1)%rows.length;
  ensureDevVisible();
  const row=rows[devSettingsSel];
  if(left||right){ if(bsAdjustableSetting210(row)) applyDevRowAdjust(row,right?1:-1); }
  if(ok) confirmSettingsRow(row);
  if(pressed.p){ scene='settings'; }
  pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.ArrowLeft=pressed.ArrowRight=pressed.w=pressed.a=pressed.s=pressed.d=pressed.p=false;
  return;
 }

}
function bsInputCharacters199(){
 if(scene!=='characters')return;
 let ok=pressed.Enter||pressed[' '],up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s,left=pressed.ArrowLeft||pressed.a,right=pressed.ArrowRight||pressed.d;
 if(characterMenuSel<bsCharacterOrder.length){if(up)characterMenuSel=(characterMenuSel+bsCharacterOrder.length-1)%bsCharacterOrder.length;if(down)characterMenuSel=(characterMenuSel+1)%bsCharacterOrder.length;if(right)characterMenuSel=bsCharacterOrder.length+Math.min(BS_CAT_PET_ORDER.length-1,characterMenuSel)}
 else{let p=characterMenuSel-bsCharacterOrder.length;if(up)p=(p+BS_CAT_PET_ORDER.length-1)%BS_CAT_PET_ORDER.length;if(down)p=(p+1)%BS_CAT_PET_ORDER.length;if(left)characterMenuSel=Math.min(bsCharacterOrder.length-1,p);else characterMenuSel=bsCharacterOrder.length+p}
 if(ok)characterMenuAction();if(pressed.p){scene='title';selected=Math.max(0,titleMenuItems().findIndex(v=>v[1]==='characters'));uiBlip()}
 if(up||down||left||right)uiBlip();pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.ArrowLeft=pressed.ArrowRight=pressed.w=pressed.a=pressed.s=pressed.d=pressed.p=false

}
function bsInputChoices199(){
 if(scene!=='level'&&scene!=='chest')return;
 const ok=pressed.Enter||pressed[' '],prev=pressed.ArrowLeft||pressed.a||pressed.ArrowUp||pressed.w,next=pressed.ArrowRight||pressed.d||pressed.ArrowDown||pressed.s,reroll=pressed.r,count=choices.length+1;
 if(prev){selected=(selected+count-1)%count;uiBlip()}if(next){selected=(selected+1)%count;uiBlip()}
 if(reroll)rerollChoices();else if(ok){
  if(selected===choices.length){if(rerollsLeft>0)rerollChoices()}
  else if(scene==='level')pick(choices[selected]);
  else{applyUpgrade(choices[selected]);chestLeft--;beep(1046,.12);if(chestLeft>0)chestChoices();else{scene='play';checkpoint()}}
 }
 pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.ArrowLeft=pressed.ArrowRight=pressed.w=pressed.a=pressed.s=pressed.d=pressed.r=false

}
function bsInputAchievements199(){
  let up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s;
  if(up){achievementSel=(achievementSel+BS_ACHIEVEMENTS.length-1)%BS_ACHIEVEMENTS.length;ensureAchievementVisible();uiBlip()}
  if(down){achievementSel=(achievementSel+1)%BS_ACHIEVEMENTS.length;ensureAchievementVisible();uiBlip()}
  if(pressed.p){scene='title';selected=Math.max(0,titleMenuItems().findIndex(v=>v[1]==='achievements'));uiBlip();try{bsPlaySfx('uiBack',.65,80)}catch(_){}}
  pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.w=pressed.s=pressed.p=false;return
 
}
function bsInputControls199(){
  const lines=bsControlsLines144(),max=Math.max(0,lines.length-9),up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s;if(up){bsControlsScroll144=Math.max(0,bsControlsScroll144-1);uiBlip()}if(down){bsControlsScroll144=Math.min(max,bsControlsScroll144+1);uiBlip()}if(pressed.p||pressed.Escape||pressed.Backspace||pressed.Enter||pressed[' ']){scene='settings';uiBlip()}
  pressed.Enter=pressed[' ']=pressed.ArrowUp=pressed.ArrowDown=pressed.w=pressed.s=pressed.p=pressed.Escape=pressed.Backspace=false;return
 
}
function bsInputRelease199(){
 if(scene==='keybinds'){
  if(bsKeybindCapture168){for(const k in pressed)pressed[k]=false;return}
  const n=BS_BINDING_KEYS_168.length+1,up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s,ok=pressed.Enter||pressed[' '];if(up)bsKeybindSel168=(bsKeybindSel168+n-1)%n;if(down)bsKeybindSel168=(bsKeybindSel168+1)%n;if(bsKeybindSel168<bsKeybindScroll168)bsKeybindScroll168=bsKeybindSel168;if(bsKeybindSel168>=bsKeybindScroll168+7)bsKeybindScroll168=bsKeybindSel168-6;
  if(ok){if(bsKeybindSel168===BS_BINDING_KEYS_168.length)bsResetBindings168();else{bsKeybindCapture168=BS_BINDING_KEYS_168[bsKeybindSel168];uiBlip()}}if(pressed.Backspace&&bsKeybindSel168<BS_BINDING_KEYS_168.length)bsAssignBinding168(BS_BINDING_KEYS_168[bsKeybindSel168],BS_BINDING_DEFAULTS_168[BS_BINDING_KEYS_168[bsKeybindSel168]]);if(pressed.r)bsResetBindings168();if(pressed.p||pressed.Escape)bsReleaseBackToSettings168();for(const k in pressed)pressed[k]=false;return
 }
 if(scene==='accessibility'){
  let up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s,left=pressed.ArrowLeft||pressed.a,right=pressed.ArrowRight||pressed.d,ok=pressed.Enter||pressed[' '];if(up)bsAccessibilitySel168=(bsAccessibilitySel168+3)%4;if(down)bsAccessibilitySel168=(bsAccessibilitySel168+1)%4;if(left||right)bsAdjustAccessibility168(right?1:-1);else if(ok)bsAdjustAccessibility168(1);if(pressed.p||pressed.Escape||pressed.Backspace)bsReleaseBackToSettings168();for(const k in pressed)pressed[k]=false;return
 }
 if(scene==='runhistory'){
  let up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s,max=Math.max(0,(saved.runHistory||[]).length-6);if(up){bsRunHistoryScroll168=clamp(bsRunHistoryScroll168-1,0,max);uiBlip()}if(down){bsRunHistoryScroll168=clamp(bsRunHistoryScroll168+1,0,max);uiBlip()}if(pressed.p||pressed.Escape||pressed.Backspace||pressed.Enter||pressed[' '])bsReleaseBackToSettings168();for(const k in pressed)pressed[k]=false;return
 }
 return;

}
function bsInputTutorial199(){
 if(scene!=='tutorial')return;
 // The title's confirm press may still be down on the first tutorial frame. Do not
 // interpret that same physical press as SKIP; require a complete release first.
 if(!bsTutorial154SkipArmed){
  const launchConfirmHeld=!!(pressed.Enter||pressed[' ']);
  bsTutorial148ClearInput();
  if(!launchConfirmHeld)bsTutorial154SkipArmed=true;
  return
 }
 if(pressed.Enter||pressed[' '])bsTutorial148Finish();
 bsTutorial148ClearInput()

}
function bsInputBossTest199(){
 if(!bsBossTestSession)return;
 if(pressed.p||pressed.Escape){bsBossTestExit();return}
 if(pressed.r)bsBossTestReset();if(pressed.n){bsBossTestSession.lowHp=!bsBossTestSession.lowHp;bsBossTestReset();bsBossTestControls()}
 if(pressed.Enter||pressed[' '])bsBossTestDash();if(pressed.f)enterFullscreen();
 for(const k in pressed)pressed[k]=false

}
function bsInputCloud199(){
 if(bsCloudOverlay){
  if(bsCloudLinkInput&&document.activeElement===bsCloudLinkInput){if(pressed.Escape||pressed.p){bsCloudLinkInput.blur();for(const k in pressed)pressed[k]=false}return}
  const ok=pressed.Enter||pressed[' '],up=pressed.ArrowUp||pressed.w,left=pressed.ArrowLeft||pressed.a,down=pressed.ArrowDown||pressed.s,right=pressed.ArrowRight||pressed.d,back=pressed.p||pressed.Escape;
  if(up||left)bsCloudMoveFocus(-1);
  if(down||right)bsCloudMoveFocus(1);
  if(ok)bsCloudActivateFocused();
  if(back&&bsCloudOverlay){bsCloudCloseOverlay();uiBlip()}
  for(const k in pressed)pressed[k]=false;
  return
 }

}
function bsInputMeta199(){const ok=pressed.Enter||pressed[' '],up=pressed.ArrowUp||pressed.w,down=pressed.ArrowDown||pressed.s;const entries=metaEntries(),count=entries.length;if(up){selected=(selected+count-1)%count;ensureMetaVisible()}if(down){selected=(selected+1)%count;ensureMetaVisible()}if(ok){const e=entries[selected];if(e.type==='upgrade'){let k=e.data[1],cost=metaCost(k);if(saved.coins>=cost&&saved[k]<20){saved.coins-=cost;saved[k]++;save();beep(900,.06)}}else{const key=e.data[1];if(key==='exportSave')exportSave();else if(key==='importSave')importSave();else if(key==='resetSave'){if(performance.now()<resetSaveArmedUntil){resetAllSave();resetSaveArmedUntil=0}else{resetSaveArmedUntil=performance.now()+3000;beep(150,.08,'square',.08)}}}}if(pressed.p){scene='title';selected=hasCheckpoint?1:0;metaScroll=0}
}
function bsInputEnd199(){
 bsSyncEndRunScene128();
 if(scene==='dead'||scene==='victory'){
  const up=pressed.ArrowUp||pressed.ArrowLeft||pressed.w||pressed.a,down=pressed.ArrowDown||pressed.ArrowRight||pressed.s||pressed.d,ok=pressed.Enter||pressed[' '],back=pressed.p;
  if(scene==='dead'&&(up||down)){bsEndRunSelection128=1-bsEndRunSelection128;uiBlip()}
  if(back){bsClearEndRunInput128();bsReturnToTitle128();return}
  if(ok){const action=scene==='victory'||bsEndRunSelection128===1?'title':'retry';bsClearEndRunInput128();if(action==='retry')start();else bsReturnToTitle128();return}
  bsClearEndRunInput128();return
 }
 if(scene==='play'&&(pressed.Enter||pressed[' ']))bsTryDash128();
 return;

}
function settingsTouchHit(p){
 ensureSettingsVisible();const rows=settingsRows(),vis=7,rowH=22,top=49;
 for(let slot=0;slot<vis;slot++){let i=settingsScroll+slot;if(i>=rows.length)break;if(hitRect(p,60,top+slot*rowH,360,20)){settingsSel=i;let r=rows[i];if(bsAdjustableSetting210(r))bsSettingPointerAdjust210(r,p.x);else confirmSettingsRow(r);ensureSettingsVisible();return true}}
 if(hitRect(p,54,211,116,26)){settingsSel=(settingsSel+rows.length-1)%rows.length;ensureSettingsVisible();uiBlip();return true}
 if(hitRect(p,182,211,116,26)){scene='pause';pauseMenuSel=2;uiBlip();return true}
 if(hitRect(p,310,211,116,26)){settingsSel=(settingsSel+1)%rows.length;ensureSettingsVisible();uiBlip();return true}
 return false;

}
function devSettingsTouchHit(p){
 ensureDevVisible();const rows=devRows(),vis=7,rowH=22,top=54;
 for(let slot=0;slot<vis;slot++){let i=devSettingsScroll+slot;if(i>=rows.length)break;if(hitRect(p,60,top+slot*rowH,360,20)){devSettingsSel=i;let r=rows[i];if(bsAdjustableSetting210(r))bsSettingPointerAdjust210(r,p.x);else confirmSettingsRow(r);ensureDevVisible();return true}}
 if(hitRect(p,54,211,116,26)){devSettingsSel=(devSettingsSel+rows.length-1)%rows.length;ensureDevVisible();uiBlip();return true}
 if(hitRect(p,182,211,116,26)){scene='settings';uiBlip();return true}
 if(hitRect(p,310,211,116,26)){devSettingsSel=(devSettingsSel+1)%rows.length;ensureDevVisible();uiBlip();return true}
 return false;

}
function pauseTouchHit(p){for(let i=0;i<4;i++)if(hitRect(p,100,159+i*25,280,22)){bsPauseActivate270(i);uiBlip();return true}return false
}
function evolutionsTouchHit(p){if(hitRect(p,54,232,116,28)){touchRunKey('ArrowUp');return true}if(hitRect(p,182,232,116,28)){touchRunKey('p');return true}if(hitRect(p,310,232,116,28)){touchRunKey('ArrowDown');return true}return false
}
function characterMenuTouchHit(p){
 const charX=24,charW=210,charTop=58,charH=24,charStep=27;for(let i=0;i<bsCharacterOrder.length;i++)if(hitRect(p,charX,charTop+i*charStep,charW,charH)){characterMenuSel=i;characterMenuAction();return true}
 const petX=246,petW=210,petTop=58,petH=40,petStep=46;for(let i=0;i<BS_CAT_PET_ORDER.length;i++)if(hitRect(p,petX,petTop+i*petStep,petW,petH)){characterMenuSel=bsCharacterOrder.length+i;characterMenuAction();return true}
 if(hitRect(p,155,244,170,20)){scene='title';selected=Math.max(0,titleMenuItems().findIndex(v=>v[1]==='characters'));uiBlip();return true}return false

}
function achievementTouchHit(p){
 const top=50,rowH=25,visible=7;ensureAchievementVisible();
 for(let slot=0;slot<visible;slot++){let i=achievementScroll+slot;if(i<BS_ACHIEVEMENTS.length&&hitRect(p,32,top+slot*rowH,416,22)){achievementSel=i;ensureAchievementVisible();uiBlip();return true}}
 if(hitRect(p,54,236,116,26)){achievementSel=Math.max(0,achievementSel-1);ensureAchievementVisible();uiBlip();return true}
 if(hitRect(p,182,236,116,26)){scene='title';selected=Math.max(0,titleMenuItems().findIndex(v=>v[1]==='achievements'));uiBlip();return true}
 if(hitRect(p,310,236,116,26)){achievementSel=Math.min(BS_ACHIEVEMENTS.length-1,achievementSel+1);ensureAchievementVisible();uiBlip();return true}
 return false

}
function bsMechChoiceHit(p){
 const l=BS_MECH_CHOICE_LAYOUT;
 for(let i=0;i<choices.length;i++){let px=bsChoiceCardX212(i);if(hitRect(p,px,l.cardY,l.cardW,l.cardH)){selected=i;touchConfirmNow();return true}}
 if(hitRect(p,l.rerollX,l.rerollY,l.rerollW,l.rerollH)){selected=choices.length;touchConfirmNow();return true}
 return false

}
function touchMetaHit(p){if(hitRect(p,54,232,116,28)){touchRunKey('ArrowUp');return true}if(hitRect(p,182,232,116,28)){touchRunKey('p');return true}if(hitRect(p,310,232,116,28)){touchRunKey('ArrowDown');return true}
 const entries=metaEntries(),visible=6,rowH=28,top=57;
 ensureMetaVisible();
 for(let slot=0;slot<visible;slot++){
  let i=metaScroll+slot;
  if(i>=entries.length) break;
  if(hitRect(p,32,top+slot*rowH,416,24)){selected=i;touchConfirmNow();return true}
 }
 if(metaScroll>0 && hitRect(p,224,50,32,18)){touchRunKey('ArrowUp');return true}
 if(metaScroll+visible<entries.length && hitRect(p,224,232,32,20)){touchRunKey('ArrowDown');return true}
 if(hitRect(p,120,246,240,24)){touchRunKey('p');return true}
 return false;

}
function titleHitTest(p){
 for(const [button,action] of [[BS_SOURCE_FORUM_BUTTON,'sourceForum'],[BS_PRIVACY_BUTTON,'privacy']]){
  if(hitRect(p,button.x,button.y,button.w,button.h)){
   selected=Math.max(0,titleMenuItems().findIndex(v=>v[1]===action));titleAction();return true
  }
 }
 
let b=BS_ACH_TITLE_BUTTON;if(hitRect(p,b.x,b.y,b.w,b.h)){selected=Math.max(0,titleMenuItems().findIndex(v=>v[1]==='achievements'));titleAction();return true}if(saved.ngPlusUnlocked&&hitRect(p,150,98,180,12)){bsToggleNgPlus();return true}
 if(titleSaveOpen){let l=titleSaveLayout();for(let i=0;i<titleSaveActions.length;i++)if(hitRect(p,l.rowX,l.rowY+i*l.rowH,l.rowW,l.buttonH)){titleSaveSelected=i;touchConfirmNow();return true}if(hitRect(p,l.closeX,l.closeY,l.closeW,l.closeH)){titleSaveOpen=false;uiBlip();return true}return true}
 if(hitRect(p,56,72,368,23)){stage=(stage+(p.x<W/2?-1:1)+saved.stageUnlock)%saved.stageUnlock;selected=0;uiBlip();return true}
 let items=titleMenuItems(),top=118,rowH=24;for(let i=0;i<items.length;i++)if(items[i][2]!=='small'&&hitRect(p,64,top+i*rowH,352,20)){selected=i;titleAction();return true}return false;

}
function bsGameplayHudPointerDown145(e,p){if(bsBossTestSession&&hitRect(p,BS_PAUSE_HUD145.x,BS_PAUSE_HUD145.y,BS_PAUSE_HUD145.w,BS_PAUSE_HUD145.h)){bsBossTestExit();return true}

 const d=BS_DASH_HUD169;
 if(bsMobileDashVisible169()&&hitRect(p,d.x,d.y,d.w,d.h)){bsTryDash128();return true}
 const b=BS_PAUSE_HUD145;if(!hitRect(p,b.x,b.y,b.w,b.h))return false;
 if(e.pointerType==='mouse')bsMouseCancelNavigation();else{touch.id=null;touch.x=touch.y=touch.ox=touch.oy=0}
 bsStopBgm(false);checkpoint();pauseMenuSel=0;scene='pause';uiBlip();return true

}
function bsEditableTarget168(target){return !!target&&(target.tagName==='INPUT'||target.tagName==='TEXTAREA'||target.isContentEditable)
}
function bsMappedAction168(code){return BS_BINDING_KEYS_168.find(k=>saved.keyBindings[k]===code)||null
}
function bsPointerReleaseScreen199(p){
 if(scene==='keybinds'){for(let slot=0;slot<7;slot++){let i=bsKeybindScroll168+slot;if(i>BS_BINDING_KEYS_168.length)break;if(hitRect(p,55,54+slot*22,370,20)){bsKeybindSel168=i;if(i===BS_BINDING_KEYS_168.length)bsResetBindings168();else bsKeybindCapture168=BS_BINDING_KEYS_168[i];uiBlip();return true}}if(hitRect(p,58,220,112,25)){bsKeybindSel168=(bsKeybindSel168+BS_BINDING_KEYS_168.length)%(BS_BINDING_KEYS_168.length+1)}else if(hitRect(p,184,220,112,25))bsReleaseBackToSettings168();else if(hitRect(p,310,220,112,25))bsKeybindSel168=(bsKeybindSel168+1)%(BS_BINDING_KEYS_168.length+1);return true}
 if(scene==='accessibility'){for(let i=0;i<4;i++)if(hitRect(p,62,66+i*31,356,26)){bsAccessibilitySel168=i;bsAdjustAccessibility168(p.x<W/2?-1:1);return true}if(hitRect(p,58,220,112,25))bsAccessibilitySel168=(bsAccessibilitySel168+3)%4;else if(hitRect(p,184,220,112,25))bsReleaseBackToSettings168();else if(hitRect(p,310,220,112,25))bsAccessibilitySel168=(bsAccessibilitySel168+1)%4;return true}
 if(scene==='runhistory'){let max=Math.max(0,(saved.runHistory||[]).length-6);if(hitRect(p,58,220,112,25))bsRunHistoryScroll168=clamp(bsRunHistoryScroll168-1,0,max);else if(hitRect(p,184,220,112,25))bsReleaseBackToSettings168();else if(hitRect(p,310,220,112,25))bsRunHistoryScroll168=clamp(bsRunHistoryScroll168+1,0,max);return true}
 return false
}
function bsInstallInput199(){if(bsInput199.installed)return;bsInput199.installed=true;
if(typeof addEventListener==='function'){
 addEventListener('gamepadconnected',e=>{bsInvalidateGamepads186();let p=e.gamepad;bsGamepadDiagPush('native-gamepadconnected',{index:p?.index??null,id:String(p?.id||'unknown').slice(0,240),mapping:p?.mapping||'none',axes:p?.axes?.length||0,buttons:p?.buttons?.length||0})});
 addEventListener('gamepaddisconnected',e=>{bsInvalidateGamepads186();let p=e.gamepad;bsGamepadDiagPush('native-gamepaddisconnected',{index:p?.index??null,id:String(p?.id||'unknown').slice(0,240)})});
 addEventListener('focus',()=>{bsInvalidateGamepads186();bsGamepadDiagPush('window-focus')});
 addEventListener('blur',()=>{bsReleaseAllInput199();bsGamepadDiagPush('window-blur')})
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{bsInvalidateGamepads186();if(document.hidden)bsReleaseAllInput199();bsGamepadDiagPush('visibility-changed',{hidden:!!document.hidden})});
bsInstallNativeInput199();window.ByteSwarmUiInput166={scroll:bsScrollInput199,scenes:[...BS_SCROLLABLE_SAFE_SCENES]};showCursor();}

// ============================================================================
// MERGED FROM: src/modules/04-audio-primitives.js
// ============================================================================
// Centralized SFX path + source-music compatibility.
// IMPORTANT LATENCY RULE:
// - UI and authored samples play immediately (or are dropped by their tiny per-key gate).
// - Hot combat synth sounds are aggressively throttled for mobile performance.
// - NOTHING is queued for later playback. A late sound is worse than a missing sound.

function rect(px,py,w,h,col){x.fillStyle=col;x.fillRect(Math.round(px),Math.round(py),w,h)}
function pixel(cx,cy,r,col){rect(cx-r,cy-r,r*2+1,r*2+1,col)}
let bsSuppressText=false;
function text(t,px,py,size=8,col=C.white,align='left'){
 if(bsSuppressText)return;
 bsRequire(typeof bsTextFrameAllowsDraw==='function','High-resolution text frame gate is missing','ui');
 if(!bsTextFrameAllowsDraw())return;
 bsRequire(typeof bsDrawHiResText==='function','High-resolution text renderer is missing','ui');
 bsRequire(bsDrawHiResText(t,px,py,size,col,align),'High-resolution text renderer rejected a visible text draw','ui')
}

const BS_COMBAT_SFX_MIN_INTERVAL_MS=1000; // legacy/low-priority synth gate
const BS_LIVE_SFX_GLOBAL_INTERVAL_MS=24;
const BS_SYNTH_VOICE_COUNT=8;
const BS_BGM_GAIN_SCALAR=2;
let bsSoundSampleBackend=null,bsSynthVoices=[],bsSynthVoiceContext=null,bsLiveSfxGlobalGate=0;
const bsLiveSfxLastByKey=new Map();
const bsSoundLastByKey=new Map();
const bsSoundStats={requested:0,played:0,dropped:0,synth:0,sample:0,ui:0,combat:0};

function syncAudioVolumes(){
 if(!audio)return;
 let sv=Math.max(0,Math.min(10,saved?.soundVolume??3))/10,
     cv=Math.max(0,Math.min(30,saved?.codedSfxVolume??25))/10,
     mv=Math.max(0,Math.min(10,saved?.musicVolume??10))/10;
 if(audio.sfx)audio.sfx.gain.value=saved?.sound===false?0:sv;
 // GENERAL SFX controls authored/sample audio only.
 // CODED SFX is independent so the two layers can actually be balanced in dense combat.
 if(audio.synthSfx)audio.synthSfx.gain.value=saved?.sound===false?0:cv;
 if(audio.music)audio.music.gain.value=saved?.music===false?0:.34*BS_BGM_GAIN_SCALAR*mv;
 if(saved?.sound===false||cv<=0)bsStopSynthVoicePool181()
}
function changeVolume(which,delta){
 if(which==='coded'){
   saved.codedSfxVolume=Math.max(0,Math.min(30,(saved.codedSfxVolume??25)+delta));
  if(delta>0)saved.sound=true;
  save();syncAudioVolumes();uiBlip();return
 }
 let k=which==='music'?'musicVolume':'soundVolume',initialValue=which==='music'?10:3;
 saved[k]=Math.max(0,Math.min(10,(saved[k]??initialValue)+delta));
 if(delta>0){if(which==='music')saved.music=true;else saved.sound=true}
 save();syncAudioVolumes();uiBlip()
}
function wakeAudio(){
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   audio.master=audio.createGain();audio.master.gain.value=.55;audio.master.connect(audio.destination);
   audio.sfx=audio.createGain();audio.sfx.connect(audio.master);
   // Persistent generated-SFX bus + limiter: louder synth layer without per-sound node churn or dense-wave clipping.
   audio.synthSfx=audio.createGain();
   audio.synthLimiter=audio.createDynamicsCompressor();
   audio.synthLimiter.threshold.value=-8;audio.synthLimiter.knee.value=6;audio.synthLimiter.ratio.value=6;
   audio.synthLimiter.attack.value=.003;audio.synthLimiter.release.value=.08;
   audio.synthSfx.connect(audio.synthLimiter);audio.synthLimiter.connect(audio.master);
   audio.music=audio.createGain();audio.music.connect(audio.master);
   audio.ready=false;syncAudioVolumes()
  }
  bsEnsureSynthVoicePool();
  if(audio.ready&&audio.state==='running')return;
  if(audio.state==='suspended')audio.resume().then(()=>{audio.ready=true;syncAudioVolumes();bsEnsureSynthVoicePool()});
  else{audio.ready=true;syncAudioVolumes();bsEnsureSynthVoicePool()}
 }catch(e){}
}
function enterFullscreen(){let root=document.documentElement;if(!document.fullscreenElement&&root.requestFullscreen)root.requestFullscreen().catch(()=>{})}
function autoFullscreenOnce(){if(autoFullscreenAsked||window.__byteSwarmFullscreenRequested)return;autoFullscreenAsked=true;window.__byteSwarmFullscreenRequested=true;enterFullscreen()}

function bsCreateSynthVoice(bus){
 const o=audio.createOscillator(),g=audio.createGain();
 o.connect(g);g.connect(bus||audio.sfx||audio.master);return{o,g,busyUntil:0,waveform:o.type}
}
function bsEnsureSynthVoicePool(){
 if(!audio||!audio.synthSfx||saved?.sound===false||(saved?.codedSfxVolume??25)<=0)return;
 if(bsSynthVoiceContext===audio&&bsSynthVoices.length===BS_SYNTH_VOICE_COUNT)return;
 bsSynthVoices=[];bsSynthVoiceContext=audio;
 try{for(let i=0;i<BS_SYNTH_VOICE_COUNT;i++){let v=bsCreateSynthVoice(audio.synthSfx);v.g.gain.value=.0001;v.o.start();bsSynthVoices.push(v)}}catch(err){bsRuntime.fatal('audio:synth-pool',err)}
}
function bsStopSynthVoicePool181(){
 for(const v of bsSynthVoices){try{v.o.stop();v.o.disconnect();v.g.disconnect()}catch(_){}}
 bsSynthVoices=[];bsSynthVoiceContext=null
}
function bsEmitPooledSfx(f,d,type,vol,sweep=1){
 if(saved?.sound===false||(saved?.codedSfxVolume??25)<=0)return false;
 let now,dur,v;
 const prepare=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('synth.prepare'):null;
 try{
  if(!audio||audio.state!=='running')wakeAudio();if(!audio||audio.state!=='running')return false;bsEnsureSynthVoicePool();
  now=audio.currentTime;dur=Math.max(.015,Math.min(.18,d??.05));
  v=bsSynthVoices.find(q=>q.busyUntil<=now+.002);if(!v)return false;
 }finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('synth.prepare',prepare)}
 const schedule=typeof bsAudioPhaseStart185==='function'?bsAudioPhaseStart185('synth.schedule'):null;
 try{
  v.busyUntil=now+dur+.004;
  const waveform=type==='sawtooth'||type==='triangle'||type==='sine'?type:'square';
  if(v.waveform!==waveform){v.o.type=waveform;v.waveform=waveform}
  v.o.frequency.cancelScheduledValues(now);v.o.frequency.setValueAtTime(Math.max(35,Math.min(1800,f??300)),now);
  v.o.frequency.exponentialRampToValueAtTime(Math.max(35,Math.min(1800,(f??300)*Math.max(.25,Math.min(2.5,sweep||1)))),now+dur);
  v.g.gain.cancelScheduledValues(now);v.g.gain.setValueAtTime(.0001,now);v.g.gain.exponentialRampToValueAtTime(Math.max(.0002,Math.min(.30,vol??.04)),now+.004);v.g.gain.exponentialRampToValueAtTime(.0001,now+dur);
  return true
 }catch(err){v.busyUntil=now;bsRuntime.fatal('audio:synth-voice',err)}
 finally{if(typeof bsAudioPhaseEnd185==='function')bsAudioPhaseEnd185('synth.schedule',schedule)}
}
function bsEmitSynthDirect(f,d,type,vol,bus=null,sweep=1){
 if(!bus&&(saved?.sound===false||(saved?.codedSfxVolume??25)<=0))return false;
 if(!audio||audio.state!=='running')wakeAudio();if(!audio)return false;
 if(!bus){let ok=bsEmitPooledSfx(f,d,type,vol,sweep);if(ok)bsSoundStats.synth++;return ok}
 try{
  const now=audio.currentTime,v=bsCreateSynthVoice(bus),dur=Math.max(.015,Math.min(.45,d??.05));
  v.o.type=type==='sawtooth'||type==='triangle'||type==='sine'?type:'square';
  v.o.frequency.setValueAtTime(Math.max(35,Math.min(1800,f??300)),now);
  v.o.frequency.exponentialRampToValueAtTime(Math.max(35,Math.min(1800,(f??300)*Math.max(.25,Math.min(2.5,sweep||1)))),now+dur);
  v.g.gain.setValueAtTime(Math.max(.0001,Math.min(.32,vol??.05)),now);v.g.gain.exponentialRampToValueAtTime(.0001,now+dur);
  v.o.start(now);v.o.stop(now+dur);return true
 }catch(err){bsRuntime.fatal('audio:synth-direct',err)}
}
function bsDefaultGateMs(category){
 if(category==='ui'||category==='sample')return 0;
 return BS_COMBAT_SFX_MIN_INTERVAL_MS
}
function bsSoundKey(kind,value,category){
 if(kind==='sample')return `sample:${value}`;
 if(category==='ui')return 'ui';
 return category||kind||'gameplay'
}
// Single SFX entry point. It is intentionally DROP-not-DELAY.
// gateMs=null uses the category default; gateMs=0 means immediate/unthrottled.
function bsSound(kind='synth',value=300,duration=.05,type='square',volume=.05,category='gameplay',priority=2,gateMs=null){
 bsSoundStats.requested++;
 if(saved?.sound===false||(
  kind==='sample'?(saved?.soundVolume??10)<=0:(saved?.codedSfxVolume??25)<=0
 )){bsSoundStats.dropped++;return false}
 const now=performance.now(),gate=gateMs==null?bsDefaultGateMs(category):Math.max(0,+gateMs||0),key=bsSoundKey(kind,value,category),last=bsSoundLastByKey.get(key)??-Infinity;
 if(gate>0&&now-last<gate){bsSoundStats.dropped++;return false}
 let ok=false;
 if(kind==='sample'){bsRequire(typeof bsSoundSampleBackend==='function','Authored SFX backend is missing','audio');ok=!!bsSoundSampleBackend(value,volume)}
 else if(kind==='synth')ok=bsEmitSynthDirect(value,duration,type,volume,null);
 else bsRequire(false,`Unknown SFX kind: ${kind}`,'audio');
 if(!ok){bsSoundStats.dropped++;return false}
 bsSoundLastByKey.set(key,now);bsSoundStats.played++;
 if(kind==='sample')bsSoundStats.sample++;
 if(category==='ui')bsSoundStats.ui++;
 if(category==='weapon'||category==='impact'||category==='gameplay')bsSoundStats.combat++;
 return true
}

// Music synthesis can specify its bus and bypass the SFX throttle entirely.
function tone(f=300,d=.05,type='square',vol=.05,bus=null){
 if(bus)return bsEmitSynthDirect(f,d,type,vol,bus);
 return bsSound('synth',f,d,type,vol,'gameplay',2,BS_COMBAT_SFX_MIN_INTERVAL_MS)
}
function beep(f=300,d=.05,type='square',vol=.05){return bsSound('synth',f,d,type,vol,'gameplay',2,BS_COMBAT_SFX_MIN_INTERVAL_MS)}
function weaponGemBeep(f=300,d=.05,type='square',vol=.05){return bsSound('synth',f,d,type,vol,'weapon',2,BS_COMBAT_SFX_MIN_INTERVAL_MS)}
const weaponAudio={};
function soundHash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
function bsLiveCombatCue(key,f,d,type,vol,gateMs=80,sweep=.7){
 bsSoundStats.requested++;
 if(scene!=='play'||saved?.sound===false||(saved?.codedSfxVolume??25)<=0){bsSoundStats.dropped++;return false}
 const now=performance.now(),last=bsLiveSfxLastByKey.get(key)??-Infinity;
 if(now-last<gateMs||now<bsLiveSfxGlobalGate){bsSoundStats.dropped++;return false}
 const ok=bsEmitPooledSfx(f,d,type,vol,sweep);if(!ok){bsSoundStats.dropped++;return false}
 bsLiveSfxLastByKey.set(key,now);bsLiveSfxGlobalGate=now+BS_LIVE_SFX_GLOBAL_INTERVAL_MS;bsSoundStats.played++;bsSoundStats.synth++;bsSoundStats.combat++;return true
}
function weaponBlip(w){
 if(scene!=='play')return;
 let state=weaponAudio[w.key]||(weaponAudio[w.key]={last:-1,streak:0}),h=soundHash(w.key),ratios=[1,1.125,1.25,1.5],pick=Math.floor(Math.random()*ratios.length);
 if(pick===state.last&&state.streak>=2)pick=(pick+1)%ratios.length;state.streak=pick===state.last?state.streak+1:1;state.last=pick;
 let modeBase=w.mode==='axe'?155:w.mode==='wave'?210:w.mode==='pulse'?260:w.mode==='orbit'?340:w.mode==='fan'?430:520,base=(modeBase+h%110)*ratios[pick]*(w.evolved?1.08:1),type=w.mode==='axe'?'sawtooth':w.mode==='pulse'||w.mode==='wave'?'square':'triangle',dur=w.mode==='axe'?.072:w.mode==='wave'?.065:.048,sweep=w.mode==='fan'?1.28:w.mode==='pulse'?1.18:w.mode==='axe'?.52:.72;
 return bsLiveCombatCue(`weapon:${w.key}`,base,dur,type,w.mode==='wave'?.17:w.mode==='axe'?.19:.145,Math.max(65,Math.min(155,(w.cd||.5)*230)),sweep)
}
function impactBlip(e){let f=e.boss?120:e.elite?185:e.type==='tank'?225:315+Math.random()*55;return bsLiveCombatCue('impact',f,e.boss?.07:.043,e.boss?'sawtooth':'triangle',e.boss?.22:.13,e.boss?72:46,e.boss?.48:.62)}
function reactionBlip(e){let f=e?.boss?92:e?.elite?145:e?.type==='tank'?175:230+Math.random()*70;return bsLiveCombatCue('reaction',f,e?.boss?.11:.065,'sawtooth',e?.boss?.24:.145,e?.boss?180:68,.38)}
function uiBlip(){return bsSound('synth',880,.032,'square',.07,'ui',12,0)}

const tracks=[
 {lead:[523,659,784,659,523,659,880,784,494,587,740,587,494,587,740,659,523,659,784,1046,880,784,659,523,494,587,740,880,740,587,494,392],bass:[131,0,131,0,147,0,165,0,123,0,123,0,110,0,98,0,131,0,131,0,147,0,165,0,123,0,110,0,98,0,82,0]},
 {lead:[392,0,494,587,659,587,494,392,440,0,523,659,784,659,523,440,494,587,659,784,880,784,659,587,440,523,659,587,523,494,440,392],bass:[98,0,98,0,110,0,123,0,110,0,110,0,131,0,147,0,98,0,98,0,110,0,123,0,147,0,131,0,110,0,98,0]},
 {lead:[659,784,880,784,659,523,587,659,740,880,988,880,740,659,587,523,659,784,1046,988,880,784,659,587,494,587,659,740,659,587,523,494],bass:[82,0,82,0,98,0,110,0,82,0,82,0,98,0,110,0,73,0,73,0,82,0,98,0,110,0,98,0,82,0,73,0]},
 {lead:[294,392,494,587,494,392,330,294,349,440,523,659,523,440,349,294,392,494,587,784,587,494,392,330,262,330,392,494,440,392,330,262],bass:[73,0,73,0,82,0,98,0,73,0,73,0,82,0,110,0,98,0,98,0,110,0,123,0,82,0,73,0,65,0,73,0]},
 {lead:[880,0,784,0,659,784,880,1046,784,0,659,0,587,659,784,880,740,0,659,0,587,659,740,880,659,0,587,0,523,587,659,740],bass:[110,0,110,0,98,0,123,0,110,0,110,0,98,0,82,0,123,0,123,0,110,0,98,0,110,0,98,0,82,0,73,0]},
 {lead:[523,0,523,659,784,659,523,494,440,523,659,784,880,784,659,523,494,0,494,587,740,587,494,440,392,440,523,659,523,494,440,392],bass:[98,0,98,0,98,0,123,0,110,0,110,0,131,0,123,0,123,0,98,0,110,0,123,0,98,0,82,0,73,0]},
 {lead:[330,392,523,659,523,392,330,0,349,440,587,698,587,440,349,0,392,494,659,784,659,494,392,0,330,392,494,587,494,392,330,0],bass:[82,0,82,0,98,0,110,0,87,0,87,0,110,0,123,0,98,0,98,0,110,0,123,0,110,0,98,0,82,0]}
];
function chipMusic(dt){if(!audio||!audio.ready||saved?.music===false||scene==='pause'||scene==='dead')return;musicTick+=dt;while(musicTick>.19){musicTick-=.19;if(musicStep%32===0){musicTrack=Math.floor(Math.random()*tracks.length);if(musicStep>0)beep(1046,.08,'square',.07)}let song=tracks[musicTrack],i=musicStep++%32;if(song.lead[i])tone(song.lead[i],.16,'square',.12,audio.music);if(song.bass[i])tone(song.bass[i],.18,'triangle',.21,audio.music);if(i%2===1)tone(song.lead[i]/2,.045,'square',.045,audio.music);if(i%4===0)tone(62,.04,'square',.06,audio.music)}}

// ============================================================================
// MERGED FROM: src/modules/05-combat-core.js
// ============================================================================
// Byte Swarm modular extraction: original lines 351-419.
// checkpoint/start, spawning, elites, bosses, weapons, status and damage.

// Issue #2 checkpoint fix: save the actual in-run player state, not just item levels.
// Item levels are UI/progression state; effects such as NANO MEDKIT regeneration live on
// player.* and must survive a browser refresh independently.
const CHECKPOINT_PLAYER_FIELDS=[
 'x','y','r','hp','max','speed','magnet','magnetBoost','armor','growth','luck','regen',
 'duration','pierce','crit','velocity','radius','face','overclock','ghostMode','deathRay','deathRayAngle'
];
function checkpointPlayerState(){
 const out={};
 for(const k of CHECKPOINT_PLAYER_FIELDS)if(player[k]!==undefined)out[k]=player[k];
 return out
}
function restoreLegacyCheckpointPlayerState(d){
 // Checkpoints created before this fix did not serialize these derived item stats.
 // Reconstruct only missing fields so old exported/checkpoint saves (including Issue #2) heal themselves.
 const p=d?.player||{},it=d?.items||{},has=k=>Object.prototype.hasOwnProperty.call(p,k),lv=k=>Math.max(0,+it[k]||0);
 if(!has('growth'))player.growth=(1+(saved.knowledge||0)*.025)+lv('growth')*.1;
 if(!has('luck'))player.luck=lv('luck')*.03;
 if(!has('regen'))player.regen=lv('regen')*.4;
 if(!has('duration'))player.duration=Math.pow(1.12,lv('duration'));
 if(!has('pierce'))player.pierce=lv('pierce');
 if(!has('crit'))player.crit=lv('crit')*.05;
 if(!has('velocity'))player.velocity=Math.pow(1.12,lv('velocity'));
 if(!has('radius'))player.radius=(1+(saved.radius||0)*.02)*Math.pow(1.1,lv('radius'))
}
function checkpoint(){
 if(scene!=='play')return;
 noteEvolutionDiscoveries();
 let data={
  player:checkpointPlayerState(),time,level,xp,need,kills,runScore,nextBoss,stage,
  storeEliteSpawned,knifeEliteSpawned,bikeEliteSpawned,scooterEliteSpawned,
  runStartCoins,runBossesKilled,runDamageByWeapon,runEvos,
  weapons:Object.fromEntries(Object.entries(weapons).map(([k,w])=>[k,{level:w.level,cd:w.cd,shots:w.shots,evolved:w.evolved}])),
  items:Object.fromEntries(Object.entries(items).map(([k,i])=>[k,i.level]))
 };
 localStorage.byteSwarmRun=JSON.stringify(data);hasCheckpoint=true
}
function resume(){
 try{
  let d=JSON.parse(localStorage.byteSwarmRun);if(!d)throw 0;
  reset();
  Object.assign(player,d.player||{});
  restoreLegacyCheckpointPlayerState(d);
  time=d.time;level=d.level;xp=d.xp;need=d.need;kills=d.kills;runScore=d.runScore;nextBoss=d.nextBoss;stage=d.stage||0;
  storeEliteSpawned=!!d.storeEliteSpawned;knifeEliteSpawned=!!d.knifeEliteSpawned;bikeEliteSpawned=!!d.bikeEliteSpawned;scooterEliteSpawned=!!d.scooterEliteSpawned;
  runStartCoins=Number.isFinite(+d.runStartCoins)?+d.runStartCoins:saved.coins;runBossesKilled=+d.runBossesKilled||0;runDamageByWeapon=d.runDamageByWeapon||{};runEvos=Array.isArray(d.runEvos)?d.runEvos:[];
  for(const [k,v] of Object.entries(d.weapons||{}))if(weapons[k])Object.assign(weapons[k],v);
  for(const [k,v] of Object.entries(d.items||{}))if(items[k])items[k].level=v;
  bsSyncWorldCamera192();scene='play';titleSaveOpen=false;beep(440,.08)
 }catch(e){let raw=localStorage.byteSwarmRun||'';if(raw&&typeof bsBackupCorruptLocalSave==='function')bsBackupCorruptLocalSave('checkpoint',raw,e);localStorage.removeItem('byteSwarmRun');hasCheckpoint=false}
}
function start(){let chosenStage=stage;reset();stage=chosenStage;player.max+=saved.hp*10;player.speed*=1+saved.haste*.03;player.speed*=1+saved.speed*.015;player.magnet*=1+saved.magnet*.05;player.armor=saved.armor*.04;player.growth*=1+saved.knowledge*.025;player.radius*=1+saved.radius*.02;player.hp=player.max;scene='play';titleSaveOpen=false;checkpoint();beep(220,.08)}
function edge(){const pad=80,side=Math.floor(Math.random()*4);if(side===0)return{x:camX-pad,y:rand(camY,camY+H)};if(side===1)return{x:camX+W+pad,y:rand(camY,camY+H)};if(side===2)return{x:rand(camX,camX+W),y:camY-pad};return{x:rand(camX,camX+W),y:camY+H+pad}}
function enemy(forceElite=false){const p=edge(),roll=Math.random(),elite=forceElite||roll<Math.min(.12,time/720),type=stageRosters[stage][Math.floor(Math.random()*stageRosters[stage].length)],artId=Math.floor(Math.random()*6),e=bsPoolTake('enemy');e.x=p.x;e.y=p.y;e.type=type;e.artId=artId;e.elite=elite;e.boss=false;e.outline=forceElite;e.hit=0;e.shot=rand(.3,1.3);e.wiggle=rand(0,7);let scale=1+time*.018;if(type==='tank'){e.r=9;e.hp=34*scale;e.speed=18;e.damage=13}else if(type==='skitter'){e.r=4;e.hp=10*scale;e.speed=Math.min(34,28+time*.008);e.damage=6}else{e.r=6;e.hp=16*scale;e.speed=Math.min(30,23+time*.008);e.damage=8}if(elite){e.r+=3;e.hp*=forceElite?3.4:2.6;e.speed*=.78;e.damage*=1.6}e.max=e.hp;enemies.push(e)}
function storeElite(){const p=edge(),scale=1+time*.018,e=bsPoolTake('enemy');e.x=p.x;e.y=p.y;e.type='storeElite';e.elite=true;e.boss=false;e.outline=true;e.hit=0;e.shot=.7;e.wiggle=rand(0,7);e.r=15;e.hp=92*scale;e.max=e.hp;e.speed=23;e.damage=18;e.cashMode=0;enemies.push(e)}
function knifeElite(){const p=edge(),scale=1+time*.018,e=bsPoolTake('enemy');e.x=p.x;e.y=p.y;e.type='knifeElite';e.elite=true;e.boss=false;e.outline=true;e.hit=0;e.shot=.8;e.wiggle=rand(0,7);e.r=14;e.hp=112*scale;e.max=e.hp;e.speed=26;e.damage=19;e.stab=0;enemies.push(e)}
function bikeElite(){const p=edge(),scale=1+time*.018,e=bsPoolTake('enemy');e.x=p.x;e.y=p.y;e.type='bikeElite';e.elite=true;e.boss=false;e.outline=true;e.hit=0;e.shot=0;e.wiggle=rand(0,7);e.r=16;e.hp=132*scale;e.max=e.hp;e.speed=35;e.damage=24;enemies.push(e)}
function scooterElite(){const p=edge(),scale=1+time*.018,e=bsPoolTake('enemy');e.x=p.x;e.y=p.y;e.type='scooterElite';e.elite=true;e.boss=false;e.outline=true;e.hit=0;e.shot=2.5;e.wiggle=rand(0,7);e.r=17;e.hp=158*scale;e.max=e.hp;e.speed=21;e.damage=26;e.rush=0;enemies.push(e)}
function minuteElite(){enemy(true);bossCall(`MINUTE ${Math.floor(time/60)} ELITE INBOUND`,1.3,C.orange);beep(155,.16,'sawtooth',.09)}
function storeVolley(e){let a0=Math.atan2(player.y-e.y,player.x-e.x),cash=e.cashMode++%2===0;for(let i=-1;i<=1;i++){let z=a0+i*.2;{let s=bsPoolTake('enemyShot');s.x=e.x;s.y=e.y-8;s.vx=Math.cos(z)*108;s.vy=Math.sin(z)*108;s.r=cash?5:4;s.life=2.5;s.type='storeShot';s.kind=cash?'cash':'bottle';s.spin=z;bsAnnotateEnemyShot(s,e);enemyShots.push(s)}}beep(cash?520:145,.07,'square',.07)}
let bsBossLockFlash=null;
function bsResetBossLockFlash(){bsBossLockFlash=null}
function bsArmBossLockFlash(delay=1.7){bsBossLockFlash={delay:Math.max(0,delay),t:0,total:.9,pinged:false}}
function bsBossLockFlashTick(dt){
 if(!bsBossLockFlash)return;
 if(bsBossLockFlash.delay>0){
  bsBossLockFlash.delay-=dt;
  if(bsBossLockFlash.delay<=0&&!bsBossLockFlash.pinged){
   bsBossLockFlash.pinged=true;bsBossLockFlash.t=bsBossLockFlash.total;
   beep(760,.055,'square',.055)
  }
  return
 }
 bsBossLockFlash.t-=dt;
 if(bsBossLockFlash.t<=0)bsBossLockFlash=null
}
function bsDrawBossLockFlash(){
 let f=bsBossLockFlash;if(!f||f.delay>0||f.t<=0)return;
 let pulse=(Math.floor((f.total-f.t)*14)&1)?1:.28;
 x.save();x.globalAlpha=pulse;
 rect(W/2-126,84,252,18,C.ink);
 x.strokeStyle=C.red;x.lineWidth=1;x.strokeRect(W/2-126.5,84.5,253,18);
 text('BOSS LOCK-ON ENGAGED',W/2,93,9,C.red,'center');
 x.restore()
}
function boss(){let p=edge(),bossHp=560+time*10,type=stage===0?'ceo':stage===1?'poopSage':'boss',e=bsPoolTake('enemy'),announceT=1.7;e.x=p.x;e.y=p.y;e.type=type;e.boss=true;e.final=true;e.elite=false;e.r=24;e.hp=bossHp;e.max=bossHp;e.speed=18;e.damage=23;e.hit=0;e.shot=1.4;e.wiggle=rand(0,7);e.throwT=rand(4.5,7.5);e.grabbed=null;if(type==='ceo'){announceT=1.8;bossCall('CEO OVERLORD: YOUR DPS IS BELOW TARGET.',announceT,C.pink)}else if(type==='poopSage'){announceT=1.3;e.shot=.7;e.fanT=7;e.fanState='idle';e.fanTime=0;e.fanDir=1;e.fanCount=0;e.phase=0;e.intro=2.4;bossCall('POOP SAGE',announceT,C.orange)}else{let def=bossDefs[stage-2],style=def[1];e.bossId=stage-2;e.bossName=def[0];e.style=style;e.shot=.8;e.phase=0;bossCall(`${def[0]} HAS JOINED THE SWARM!`,announceT,C.pink)}enemies.push(e);bsArmBossLockFlash(announceT+.06);banner=2.5;beep(90,.35,'sawtooth',.12)}
function poopVolley(e,count=3){let a0=Math.atan2(player.y-e.y,player.x-e.x),spread=count===3?.27:.19;for(let i=0;i<count;i++){let z=a0+(i-(count-1)/2)*spread;{let s=bsPoolTake('enemyShot');s.x=e.x-12;s.y=e.y-4;s.vx=Math.cos(z)*58;s.vy=Math.sin(z)*58;s.r=5;s.life=6;s.type='poop';s.spin=rand(0,6);s.turn=rand(-1,1)*.65;bsAnnotateEnemyShot(s,e);enemyShots.push(s)}}beep(118,.07,'square',.06)}
function fanBlast(e){for(const s of enemyShots)if(s.type==='poop'){let z=Math.atan2(s.y-e.y,s.x-e.x)+e.fanDir*.52;if(dist(s,e)<14)z=Math.atan2(player.y-e.y,player.x-e.x)+e.fanDir*rand(-.7,.7);let speed=e.phase?176:148;s.vx=Math.cos(z)*speed;s.vy=Math.sin(z)*speed;s.life=Math.max(s.life,e.phase?3.1:2.5);s.fanned=true;s.turn=e.fanDir*(e.phase?1.7:1.05)}bossCall('SHIT HITS THE FAN!',1.15,C.yellow);shake=4;beep(62,.22,'sawtooth',.12)}
function poopBoss(e,dt){if(e.intro>0){e.intro-=dt;if(e.intro<=1.05&&e.intro+dt>1.05)bossCall("SHIT'S ABOUT TO GET REAL, REAL QUICK!",2,C.orange);return}if(!e.phase&&e.hp/e.max<.32){e.phase=1;e.fanT=4.2;bossCall('HOLY SHIT!',1.6,C.yellow);beep(82,.25,'sawtooth',.13)}e.shot-=dt;if(e.shot<=0){poopVolley(e,e.phase?5:3);e.shot=e.phase?.66:1.05}if(e.fanState==='idle'){e.fanT-=dt;if(e.fanT<=0){e.fanState='windup';e.fanTime=e.phase?1.55:1.25;e.fanCount++;bossCall(e.fanCount%2||e.phase?'AN ILL WIND BLOWS...':'THE FAN STIRS...',1.1,C.cyan);beep(210,.12,'triangle',.08)}}else if(e.fanState==='windup'){e.fanTime-=dt;for(const s of enemyShots)if(s.type==='poop'){let fx=e.x+15,fy=e.y-7;s.vx+=(fx-s.x)*dt*(e.phase?2.7:1.8);s.vy+=(fy-s.y)*dt*(e.phase?2.7:1.8);s.life+=dt*.35;s.turn=e.fanDir*(e.phase?2.1:1.2)}if(e.fanTime<=0){fanBlast(e);e.fanState='blast';e.fanTime=.5}}else{e.fanTime-=dt;if(e.fanTime<=0){e.fanState='idle';e.fanDir*=-1;e.fanT=e.phase?5.1:8.5}}}
function bossShot(e,z,speed=112,style=e.style){let s=bsPoolTake('enemyShot');s.x=e.x;s.y=e.y;s.vx=Math.cos(z)*speed;s.vy=Math.sin(z)*speed;s.r=5;s.life=3.5;s.type='bossShot';s.style=style;s.spin=z;s.turn=style==='homing'?rand(-.8,.8):0;bsAnnotateEnemyShot(s,e);enemyShots.push(s)}
function muffledBombBlip(){/* authored explosion SFX is emitted by the centralized wrapper later in the load order */}
function flameWipe(){flameWipeT=.9;muffledBombBlip();for(const e of bsWeaponTargets245())if(!e.boss&&e.x>=camX&&e.x<=camX+W&&e.y>=camY&&e.y<=camY+H)damage(e,e.hp,C.orange);shake=7;bsPushText(player.x,player.y-26,1.2,'FIREWALL PURGE!',C.orange);}
function drawFlameWipe(){if(flameWipeT<=0)return;let p=1-flameWipeT/.9,heads=[[6,2,3,1,0],[2,6,1,3,0],[3,1,6,2,0],[1,4,2,6,0],[5,2,1,4,0]],x0=p*(W+80)-40;for(let i=0;i<54;i++){let h=heads[i%5],xx=x0+i*10,yy=H-12-h[0]*3;rect(xx,yy,8,h[0]*3,C.red);rect(xx+1,yy+4,6,Math.max(2,h[1]*3),C.orange);rect(xx+2,yy+7,4,Math.max(1,h[2]*2),C.yellow);pixel(xx+4,yy+10,1,C.white)}flameWipeT=Math.max(0,flameWipeT-1/60)}
function patternBoss(e,dt){e.shot-=dt;if(e.shot>0)return;let a=Math.atan2(player.y-e.y,player.x-e.x),hard=e.hp/e.max<.45,n=hard?2:1;e.phase+=1;for(let pass=0;pass<n;pass++){if(e.style==='web'){for(let i=-2;i<=2;i++)bossShot(e,a+i*.18,105+pass*22)}else if(e.style==='burst'){for(let i=0;i<10;i++)bossShot(e,i*Math.PI*2/10+e.phase*.15,98+pass*20)}else if(e.style==='spiral'){for(let i=0;i<6;i++)bossShot(e,e.phase*.42+i*Math.PI/3,112)}else if(e.style==='homing'){for(let i=-1;i<=1;i++)bossShot(e,a+i*.32,92+pass*14)}else if(e.style==='bloom'){for(let i=0;i<8;i++)bossShot(e,i*Math.PI/4+a*.18,75+pass*16)}else{for(let i=-3;i<=3;i++)bossShot(e,a+i*.12,145+pass*15)}}e.shot=hard?.58:.9;beep(120+(e.bossId%6)*34,.07,'triangle',.07)}

// Projectile weapons that detonate once at impact or at the end of their path.
// Each detonation owns exactly one visual shockwave; per-enemy hit shockwaves are forbidden.
const BS_EXPLOSIVE_WEAPONS=Object.freeze({
 // Shake values are now LOCAL blast displacement amplitudes and are half the old camera-shake strength.
 bomb:{radius:52,damage:.92,terrain:1.0,shake:2.4},
 // BOOMER CHIP: the boom is literal. One detonation on impact or travel end.
 boomer:{radius:40,damage:.86,terrain:.62,shake:1.7},
 fireball:{radius:28,damage:.78,terrain:.45,shake:1.1},
 comet:{radius:44,damage:.88,terrain:.78,shake:1.9},
 star:{radius:38,damage:.84,terrain:.68,shake:1.6},
 // PIXEL CANNON was already explosive; make its blast unmistakably cannon-sized.
 cannon:{radius:46,damage:.95,terrain:.82,shake:2.1}
});
let bsDamageOrigin=null;
function bsExplosiveConfig(key){return BS_EXPLOSIVE_WEAPONS[key]||null}
function bsIsExplosiveProjectile(b){return !!(b&&b.type!=='orb'&&bsExplosiveConfig(b.asset))}

// One weapon may own at most ten live projectile bodies. This is the shared
// balance ceiling for normal volleys, evolutions, delayed queues, reflections,
// and split children; procedural rings/zones are intentionally not projectiles.
const BS_WEAPON_PROJECTILE_CAP=10;
function bsWeaponProjectileCount(key){let n=0;for(const b of bullets)if(b?.life>0&&b.asset===key)n++;return n}
function bsCanSpawnWeaponProjectile(key){return !!key&&bsWeaponProjectileCount(key)<BS_WEAPON_PROJECTILE_CAP}

const BS_BOMB_THROW_SPACING=.17,BS_BOMB_THROW_QUEUE_LIMIT=BS_WEAPON_PROJECTILE_CAP;
let bsBombThrowQueue=[],bsBombThrowClock=0;
function bsClearBombThrowQueue(){bsBombThrowQueue.length=0;bsBombThrowClock=0}
function bsQueueBombVolley(w,count){
 const spec={
  damage:w.damage+saved.power*2+items.power.level*3+(w.level-1)*3,
  speed:w.speed*player.velocity,
  life:1.25*player.duration,
  radius:4*player.radius,
  col:w.col,evo:!!w.evolved
 };
 for(let i=0;i<count&&bsBombThrowQueue.length<BS_BOMB_THROW_QUEUE_LIMIT;i++)bsBombThrowQueue.push({...spec})
}
function bsSpawnQueuedBomb(spec){
 // Each grenade chooses its own completely independent vector instead of using a fixed fan.
 if(!bsCanSpawnWeaponProjectile('bomb'))return false;
 let ang=Math.random()*Math.PI*2,
     speed=spec.speed*rand(.86,1.14),
     life=spec.life*rand(.88,1.12),
     b=bsPoolTake('bullet');
 b.x=player.x;b.y=player.y;
 b.vx=Math.cos(ang)*speed;b.vy=Math.sin(ang)*speed;
 b.r=spec.radius;b.life=life;b.damage=spec.damage;b.type='wand';b.asset='bomb';b.col=spec.col;
 b.angle=ang;b.spin=rand(0,Math.PI*2);b.heal=false;b.targetBoss=null;b.evo=spec.evo;b.pierce=0;b.exploded=false;
 // Ground position remains b.x/b.y for gameplay; arcY is render-only fake height.
 b.arcAge=0;b.arcDuration=life;b.arcHeight=rand(17,27)*Math.max(.8,player.radius||1);b.arcY=0;
 bullets.push(b);
 weaponBlip(weapons.bomb);return true
}
function bsUpdateBombThrowQueue(dt){
 if(!bsBombThrowQueue.length){bsBombThrowClock=0;return}
 bsBombThrowClock-=dt;
 if(bsBombThrowClock>0)return;
 bsSpawnQueuedBomb(bsBombThrowQueue.shift());
 bsBombThrowClock=BS_BOMB_THROW_SPACING
}

function shoot(w){
 const mode=w.mode,pattern=w.evolved?evo[w.key]?.[2]:null;
 let target=null,nearestSq=Infinity,aliveCount=0;
 for(const e of bsWeaponTargets245()){
  if(!(e.hp>0))continue;aliveCount++;
  if(e.boss){target=e;break}
  let dx=e.x-player.x,dy=e.y-player.y,d2=dx*dx+dy*dy;
  if(d2<nearestSq){nearestSq=d2;target=e}
 }
 if(!aliveCount||!target)return;
 if(mode==='pulse'){
  const radius=(35+w.level*8)*(w.evolved?1.55:1)*player.radius,baseDamage=w.damage+w.level*3;
  // v0.9.21: the five ring-family weapons now own distinct mechanics/art. Damage is
  // resolved by their moving edge/zones in simulation instead of an instant radius check.
  if(w.key==='aura'){
   let r=bsPushRing(player.x,player.y,radius,1.35,1.35,'#ff4fd8','aura');
   r.ringKind='phase';r.dir=((w._phaseDir=(w._phaseDir||1)*-1)>0)?1:-1;r.damage=baseDamage;r.edge=5;r.hitList.length=0
  }else if(w.key==='flame'){
   let qty=Math.min(4,1+Math.floor((w.level-1)/2)+(w.evolved?1:0));
   for(let i=0;i<qty;i++){let a=Math.random()*Math.PI*2,d=rand(radius*.30,radius*.92),r=bsPushRing(player.x+Math.cos(a)*d,player.y+Math.sin(a)*d,Math.max(13,radius*.30),1.15,1.15,C.orange,'flame');r.ringKind='firepool';r.damage=baseDamage*.72;r.tick=.05+Math.random()*.15;r.hitCd.clear();r.seed=Math.random()*30;r.evolved=!!w.evolved}
  }else if(w.key==='rose'){
   let qty=Math.min(3,1+Math.floor((w.level-1)/3)+(w.evolved?1:0));
   for(let i=0;i<qty;i++){let a=Math.random()*Math.PI*2,r=bsPushRing(player.x,player.y,radius,1.45,1.45,'#53d66f','rose');r.ringKind='vine';r.angle=a;r.damage=baseDamage;r.hitList.length=0;r.seed=Math.random()*20}
  }else if(w.key==='mushroom'){
   let qty=Math.min(4,1+Math.floor((w.level-1)/2)+(w.evolved?1:0));
   for(let i=0;i<qty;i++){let a=Math.random()*Math.PI*2,d=rand(radius*.28,radius*.80),r=bsPushRing(player.x,player.y,Math.max(15,radius*.36),1.7,1.7,'#b7d94b','mushroom');r.ringKind='spore';r.tx=player.x+Math.cos(a)*d;r.ty=player.y+Math.sin(a)*d;r.damage=baseDamage*.55;r.hitCd.clear();r.seed=Math.random()*30}
  }else if(w.key==='void'){
   let r=bsPushRing(player.x,player.y,radius,1.25,1.25,'#b54cff','void');r.ringKind='voidphase';r.damage=baseDamage;r.edge=6;r.hitList.length=0;r.seed=Math.random()*30
  }else{
   let rr=radius*radius;bsPushRing(player.x,player.y,radius,.42,.42,w.col,w.key);for(const e of bsWeaponTargets245())if(e.hp>0){let dx=e.x-player.x,dy=e.y-player.y;if(dx*dx+dy*dy<=rr)damage(e,baseDamage,w.col,w.key==='tooth',w.key)}
  }
  weaponBlip(w);return
 }
 if(mode==='orbit'){
  let count=Math.min(BS_WEAPON_PROJECTILE_CAP,w.shots+(w.evolved?2:0));
  for(let i=0;i<count;i++){
   if(!bsCanSpawnWeaponProjectile(w.key))break;
   let b=bsPoolTake('bullet');b.x=player.x;b.y=player.y;b.r=5;b.life=5;b.damage=w.damage+(w.level-1)*4;b.type='orb';b.asset=w.key;b.col=w.col;b.spin=i*Math.PI*2/count;b.hit=0;b.evo=w.evolved;b.angle=0;b.vx=0;b.vy=0;b.heal=false;b.targetBoss=null;b.pierce=0;bullets.push(b)
  }
  weaponBlip(w);return
 }
 const base=Math.atan2(target.y-player.y,target.x-player.x);
 let explosive=bsExplosiveConfig(w.key),count=mode==='wave'?(explosive?Math.max(1,Math.min(w.evolved?4:3,w.shots)):6+w.shots*2):mode==='fan'?2+w.shots:w.shots;
 if(pattern==='burst')count=8+w.shots;else if(pattern==='spiral')count=5+w.shots;else if(pattern==='prism'||pattern==='fork'||pattern==='cross')count=5+w.shots;else if(pattern==='rail')count=3;else if(pattern==='rainbow')count=7;else if(pattern==='meteor')count=3;else if(pattern==='cleave')count=w.shots+3;else if(pattern==='wave'&&!explosive)count=12+w.shots*3;
 if(explosive)count=Math.max(1,Math.min(w.evolved?4:3,count));
 count=Math.min(BS_WEAPON_PROJECTILE_CAP,count);
 // BOMB SATCHEL / DOOM BLOOM throws are intentionally serial: pew, pew, pew.
 // Overclock can append more grenades, but the queue still emits exactly one at a time.
 if(w.key==='bomb'){bsQueueBombVolley(w,count);return}
 for(let n=0;n<count;n++){
  if(!bsCanSpawnWeaponProjectile(w.key))break;
  let ang=mode==='wave'?(explosive?base+(n-(count-1)/2)*.20:n*Math.PI*2/count+time*.4):base+(n-(count-1)/2)*(mode==='fan'?.28:.22);
  if(pattern==='burst')ang=base+(n-(count-1)/2)*.16;if(pattern==='spiral')ang=base+n*Math.PI*2/count+time*3;if(pattern==='prism')ang=base+(n-(count-1)/2)*.16;if(pattern==='fork')ang=base+(n-(count-1)/2)*.12;if(pattern==='cross')ang=base+(n%2?Math.PI/2:-Math.PI/2);if(pattern==='rainbow')ang=base+(n-3)*.1;if(pattern==='cleave')ang=base+(n-(count-1)/2)*.34;if(pattern==='meteor')ang=base+(n-1)*.25;
  let speed=w.speed*player.velocity*(pattern==='rail'?1.8:1),life=(mode==='axe'?1.7:1.25)*player.duration,b=bsPoolTake('bullet');
  b.x=player.x;b.y=player.y;b.vx=Math.cos(ang)*speed;b.vy=Math.sin(ang)*speed;b.r=(mode==='axe'?5:mode==='wave'?4:3)*player.radius;b.life=life;b.damage=w.damage+saved.power*2+items.power.level*3+(w.level-1)*3;b.type=mode==='axe'?'axe':'wand';b.asset=w.key;b.col=w.col;b.angle=ang;b.spin=0;b.heal=w.key==='tooth';b.targetBoss=target.boss?target:null;b.evo=w.evolved;b.pierce=explosive?0:player.pierce+(w.evolved?1:0);b.exploded=false;bullets.push(b)
 }
 weaponBlip(w)
}

const weaponStatus={
  aura:'burn',fireball:'burn',flame:'burn',phoenix:'burn',
  ice:'slow',slime:'slow',bubble:'slow',
  void:'poison',mushroom:'poison',
  spark:'shock',fork:'shock',
  mirror:'confuse',rainbow:'confuse',
  axe:'knockback',bomb:'knockback',boomer:'knockback',mace:'knockback',cannon:'knockback'
};

// Elite/boss rule: DOTs are legal, crowd control is not.
function bsCrowdControlImmune(e){return !!(e&&(e.boss||e.elite))}

// Broad families keep the resistance system readable.
const BS_DAMAGE_FAMILY=Object.freeze({
 wand:'ARCANE',holy:'ARCANE',laser:'ARCANE',rose:'ARCANE',tooth:'ARCANE',boombox:'ARCANE',mirror:'ARCANE',rainbow:'ARCANE',orb:'ARCANE',
 aura:'FIRE',fireball:'FIRE',flame:'FIRE',phoenix:'FIRE',
 ice:'FROST',bubble:'FROST',
 spark:'SHOCK',fork:'SHOCK',
 slime:'TOXIN',void:'TOXIN',mushroom:'TOXIN',
 bomb:'EXPLOSIVE',boomer:'EXPLOSIVE',comet:'EXPLOSIVE',star:'EXPLOSIVE',cannon:'EXPLOSIVE',
 axe:'KINETIC',needle:'KINETIC',shuriken:'KINETIC',saw:'KINETIC',shield:'KINETIC',mace:'KINETIC',bone:'KINETIC',drill:'KINETIC',cross:'KINETIC'
});
const BS_DAMAGE_FAMILIES=Object.freeze(['FIRE','FROST','SHOCK','TOXIN','EXPLOSIVE','KINETIC','ARCANE']);

// One intentionally nasty resistance per stage boss. Matching family = 80% reduction.
const BS_BOSS_RESIST_FAMILY=Object.freeze([
 'KINETIC','TOXIN','FROST','ARCANE','SHOCK',
 'FIRE','KINETIC','TOXIN','EXPLOSIVE','ARCANE',
 'FROST','SHOCK','FIRE','KINETIC','TOXIN',
 'EXPLOSIVE','ARCANE','FROST','SHOCK','EXPLOSIVE'
]);
// Every fifth stage boss reflects its resisted family.
const BS_REFLECT_BOSS_STAGES=new Set([5,10,15,20]);
let bsDotDamageTick=false;

function bsWeaponDamageFamily(key){return BS_DAMAGE_FAMILY[key]||'ARCANE'}
function bsEliteResistanceFamily(e){
 if(!e||!e.elite||e.boss)return null;
 if(e._resistFamily)return e._resistFamily;
 let h=((stage+1)*97+(e.artId||0)*31+String(e.type||'elite').length*17)>>>0;
 for(const ch of String(e.type||''))h=(h*33+ch.charCodeAt(0))>>>0;
 e._resistFamily=BS_DAMAGE_FAMILIES[h%BS_DAMAGE_FAMILIES.length];
 return e._resistFamily
}
function bsEnemyResistanceFamily(e){
 if(!e)return null;
 if(e.boss)return BS_BOSS_RESIST_FAMILY[Math.max(0,Math.min(19,stage|0))]||null;
 return bsEliteResistanceFamily(e)
}
function bsEnemyDamageMultiplier(e,key){
 let family=bsWeaponDamageFamily(key),resist=bsEnemyResistanceFamily(e);
 if(!resist||family!==resist)return 1;
 return e.boss?.20:.35
}
function bsMaybeShowResist(e,family){
 if(!e||!family)return;
 let now=Number.isFinite(time)?time:0;
 if(now<(e._resistNoticeAt||0))return;
 e._resistNoticeAt=now+.55;
 bsPushText(e.x,e.y-e.r-12,.55,`RESIST ${family}`,e.boss?C.pink:C.orange)
}
function bsMaybeReflectBossHit(e,rawDamage,family){
 if(bsDotDamageTick||!e?.boss||!BS_REFLECT_BOSS_STAGES.has((stage|0)+1)||!(e.hp>0))return;
 let resist=bsEnemyResistanceFamily(e);
 if(!resist||family!==resist)return;
 // Player i-frames cap rapid-fire reflection frequency.
 let reflected=Math.max(2,Math.min(8,rawDamage*.15));
 bsPushText(player.x,player.y-15,.55,`REFLECT ${Math.ceil(reflected)}`,C.pink);
 hurt(reflected)
}

function applyWeaponStatus(e,key){
 const st=weaponStatus[key];if(!st||!e||e.hp<=0)return;
 // Burn and poison remain legal on elites/bosses.
 if(st==='burn'){
  e.burn=Math.max(e.burn||0,2.5);e.burnSource=key
 }else if(st==='poison'){
  e.poison=Math.max(e.poison||0,key==='void'?4.5:5.5);e.poisonSource=key
 }else if(bsCrowdControlImmune(e)){
  return
 }else if(st==='slow'){
  e.slow=Math.max(e.slow||0,key==='ice'?2.2:1.35)
 }else if(st==='shock'){
  e.stun=Math.max(e.stun||0,.48)
 }else if(st==='confuse'){
  e.confused=Math.max(e.confused||0,1.35);
  e.confuseAngle=Math.random()*Math.PI*2
 }else if(st==='knockback'){
  let ox=bsDamageOrigin?.x??player.x,oy=bsDamageOrigin?.y??player.y,dx=e.x-ox,dy=e.y-oy,q=Math.hypot(dx,dy)||1;
  e.knockVX=(e.knockVX||0)+dx/q*92;
  e.knockVY=(e.knockVY||0)+dy/q*92
 }
}

const BS_DEATH_POOF_COLORS=Object.freeze(['#69d7ff','#ff6ba6','#ffeb70','#80e890','#b56cff','#ff9f5c','#f4f7ff']);
const BS_DEATH_FIREWORK_CHANCE=.001;
function bsSpawnEnemyDeathFx(e){
 const col=e.boss?C.yellow:e.elite?C.orange:BS_DEATH_POOF_COLORS[Math.floor(Math.random()*BS_DEATH_POOF_COLORS.length)];
 if(!e.boss&&!e.elite&&Math.random()<BS_DEATH_FIREWORK_CHANCE){
  const n=bsPerfCount(22,8),phase=Math.random()*Math.PI*2;
  for(let i=0;i<n;i++){let a=phase+i*Math.PI*2/n,speed=rand(72,132);bsPushParticle(e.x,e.y,Math.cos(a)*speed,Math.sin(a)*speed,rand(.55,.95),col)}
  return {col,firework:true}
 }
 for(let i=0,n=bsPerfCount(e.boss?32:7,3);i<n;i++)bsPushParticle(e.x,e.y,rand(-65,65),rand(-65,65),rand(.25,.65),col);
 return {col,firework:false}
}

function damage(e,n,col,heal=false,weaponKey=null){
 let crit=Math.random()<player.crit;if(crit)n*=2;
 let rawDamage=n,family=weaponKey?bsWeaponDamageFamily(weaponKey):null,mult=weaponKey?bsEnemyDamageMultiplier(e,weaponKey):1;
 if(mult<1){n*=mult;bsMaybeShowResist(e,family)}
 e.hp-=n;
 if(weaponKey)runDamageByWeapon[weaponKey]=(runDamageByWeapon[weaponKey]||0)+n;
 e.hit=.12;
 if(weaponKey)applyWeaponStatus(e,weaponKey);
 if(bsAllowDamageText())bsPushText(e.x,e.y-8,.35,`-${Math.ceil(n)}${crit?' CRIT':''}`,crit?C.yellow:col);
 if(heal&&player.hp<player.max){player.hp=Math.min(player.max,player.hp+1);bsPushText(player.x,player.y-13,.45,'+1 HP',col)}
 if(typeof bsCombatImpactFx==='function')bsCombatImpactFx(e,{damage:n,rawDamage,crit,col,weaponKey,family,resisted:mult<1});
 if(e.hp>0){if(mult<1)bsMaybeReflectBossHit(e,rawDamage,family);impactBlip(e)}
 if(e.hp<=0){reactionBlip(e);kills++;runScore+=e.boss?80:e.elite?6:e.type==='tank'?3:1;let value=e.elite?4:e.boss?40:e.type==='tank'?2:1;for(let k=0;k<(e.boss?16:e.elite?4:1);k++)bsPushGem(e.x,e.y,value);if(e.elite&&!e.boss)loot.push({x:e.x,y:e.y,type:'crate',eliteStash:true,hp:999,life:45});if(Math.random()<.001+player.luck*.02+saved.luck*.0015)loot.push({x:e.x,y:e.y,type:'food',life:15});if(!e.elite&&!e.boss&&Math.random()<.001)loot.push({x:e.x,y:e.y,type:'magnet',life:10});if(!e.elite&&!e.boss&&Math.random()<.002)loot.push({x:e.x,y:e.y,type:'firewall',life:12});bsSpawnEnemyDeathFx(e);if(e.boss){for(const s of enemyShots)bsPoolRelease('enemyShot',s);enemyShots=[];saved.bosses++;runBossesKilled++;saved.coins+=coinGain(500+stage*100);saved.stageUnlock=Math.max(saved.stageUnlock,Math.min(20,stage+2));buildRunSummary('victory');localStorage.removeItem('byteSwarmRun');hasCheckpoint=false;scene='victory'}}
}

function gain(v){xp+=v*player.growth;bsGemPickupSound(v);while(xp>=need){xp-=need;level++;need=Math.floor(need*1.03+5);levelUp()}}

// ============================================================================
// MERGED FROM: src/modules/06-performance-progression.js
// ============================================================================
// Byte Swarm modular extraction: original lines 420-449.
// spatial hashes, adaptive visual load and upgrade progression.

// === v0.8.30 MOBILE / CPU PERFORMANCE CORE ===
// The game still simulates the same swarm. These helpers cut repeated CPU work and
// let purely visual density scale down only when real frame time says the device needs it.
const BS_SPATIAL_CELL=64;
let bsEnemySpatial=new Map(),bsGemSpatial=new Map(),bsSpatialScratch=[];
let bsGemSoundGate=0,bsPerfFrameId=0;
const bsPerf={level:2,emaMs:16.7,stressMs:0,relaxMs:0};
if(touchCapable&&(navigator.hardwareConcurrency||8)<=4)bsPerf.level=1;
function bsGridKey(gx,gy){return `${gx},${gy}`}
function bsGridInsert(map,obj){let gx=Math.floor(obj.x/BS_SPATIAL_CELL),gy=Math.floor(obj.y/BS_SPATIAL_CELL),k=bsGridKey(gx,gy),a=map.get(k);if(a)a.push(obj);else map.set(k,[obj])}
function bsRebuildEnemySpatialHash(){bsEnemySpatial.clear();for(const e of enemies)if(e&&e.hp>0)bsGridInsert(bsEnemySpatial,e)}
function bsRebuildGemSpatialHash(){bsGemSpatial.clear();for(const g of gems)if(g&&!g.taken)bsGridInsert(bsGemSpatial,g)}
function bsSpatialQuery(map,cx,cy,radius){bsSpatialScratch.length=0;let minX=Math.floor((cx-radius)/BS_SPATIAL_CELL),maxX=Math.floor((cx+radius)/BS_SPATIAL_CELL),minY=Math.floor((cy-radius)/BS_SPATIAL_CELL),maxY=Math.floor((cy+radius)/BS_SPATIAL_CELL);for(let gx=minX;gx<=maxX;gx++)for(let gy=minY;gy<=maxY;gy++){let a=map.get(bsGridKey(gx,gy));if(a)for(let i=0;i<a.length;i++)bsSpatialScratch.push(a[i])}return bsSpatialScratch}
function bsEnemyCandidatesNear(cx,cy,radius=56){return bsSpatialQuery(bsEnemySpatial,cx,cy,radius)}
function bsGemCandidatesNear(cx,cy,radius=48){return bsSpatialQuery(bsGemSpatial,cx,cy,radius)}
function bsCompactGems(){let w=0;for(let i=0;i<gems.length;i++){let g=gems[i];if(g&&!g.taken)gems[w++]=g;else if(g)bsPoolRelease('gem',g)}gems.length=w}
function bsGemPickupSound(v){let now=performance.now();if(now<bsGemSoundGate)return;bsGemSoundGate=now+BS_COMBAT_SFX_MIN_INTERVAL_MS;let amount=Math.max(1,+v||1),pitch=amount>12?1040:amount>4?920:760;weaponGemBeep(pitch,.05,'triangle',.06)}
function bsPerfFrame(frameMs){bsPerfFrameId++;if(scene!=='play'&&scene!=='deathfx'){bsPerf.stressMs=0;bsPerf.relaxMs=Math.min(5000,bsPerf.relaxMs+16);return}if(!Number.isFinite(frameMs)||frameMs<=0||frameMs>80)return;bsPerf.emaMs=bsPerf.emaMs*.93+frameMs*.07;if(bsPerf.emaMs>22.5){bsPerf.stressMs+=frameMs;bsPerf.relaxMs=0;if(bsPerf.stressMs>900&&bsPerf.level>0){bsPerf.level--;bsPerf.stressMs=0}}else if(bsPerf.emaMs<18.2){bsPerf.relaxMs+=frameMs;bsPerf.stressMs=Math.max(0,bsPerf.stressMs-frameMs*.4);if(bsPerf.relaxMs>5000&&bsPerf.level<2){bsPerf.level++;bsPerf.relaxMs=0}}else{bsPerf.stressMs=Math.max(0,bsPerf.stressMs-frameMs*.15);bsPerf.relaxMs=Math.max(0,bsPerf.relaxMs-frameMs*.3)}}
function bsVisualScale(){if(scene==='title')return 1;return bsPerf.level===2?1:bsPerf.level===1?.74:.46}
function bsPerfCount(n,min=1){return Math.max(min,Math.ceil(n*bsVisualScale()))}
function bsPerfParticleStep(){return bsPerf.level===2?1:bsPerf.level===1?2:3}
let bsDamageTextFrame=-1,bsDamageTextCount=0;
function bsAllowDamageText(){if(bsDamageTextFrame!==bsPerfFrameId){bsDamageTextFrame=bsPerfFrameId;bsDamageTextCount=0}let cap=bsPerf.level===2?24:bsPerf.level===1?12:6;if(bsDamageTextCount>=cap)return false;bsDamageTextCount++;return true}
function upgradePool(ownedOnly=false){let pool=[],weaponSlots=Object.values(weapons).filter(w=>w.level>0).length,itemSlots=Object.values(items).filter(i=>i.level>0).length;for(const [key,w] of Object.entries(weapons)){if(w.level>=w.max||(!w.level&&(ownedOnly||weaponSlots>=6)))continue;pool.push(['weapon',key,`${w.name} ${w.level?'+1':'NEW'}`,w.level?`TIER ${w.level+1}/8 · more output`:`TIER 0/8 · Add this weapon to your loadout`])}for(const [key,i] of Object.entries(items)){if(key==='magnet'||i.level>=i.max||(!i.level&&(ownedOnly||itemSlots>=6)))continue;pool.push(['item',key,`${i.name} ${i.level?'+1':'NEW'}`,i.level?`TIER ${i.level+1}/5 · ${i.desc}`:`TIER 0/5 · ${i.desc}`])}return pool}
function exhaustedChoices(){return [['food','apple','APPLE','RESTORE 15% HP'],['coins','coins','10 COINS','BANK IT']]}
function rerollChoices(){if(rerollsLeft<=0)return;if(scene==='level'){rerollsLeft--;levelUp();return}if(scene==='chest'){rerollsLeft--;chestChoices();return}}
function levelUp(){scene='level';let pool=upgradePool();choices=[];while(choices.length<3&&pool.length){let i=Math.floor(Math.random()*pool.length);choices.push(pool.splice(i,1)[0])}if(!choices.length)choices=exhaustedChoices();selected=0;beep(880,.12,'square',.05)}
function chestChoices(){let pool=upgradePool(true),evolves=[];for(const [key,w] of Object.entries(weapons))if(w.level>=w.max&&!w.evolved&&evo[key]&&items[evo[key][0]].level>=items[evo[key][0]].max)evolves.push(['evolve',key,evo[key][1],`MAX ${w.name} + MAX ${items[evo[key][0]].name}`]);choices=[];if(evolves.length&&Math.random()<.5)choices.push(evolves.splice(Math.floor(Math.random()*evolves.length),1)[0]);pool.push(...evolves);if(Math.random()<.001)choices.push(['tempMagnet','magnet','MAGNET MAYHEM','10 SEC · SCREEN VACUUM']);while(choices.length<3&&pool.length){let i=Math.floor(Math.random()*pool.length);choices.push(pool.splice(i,1)[0])}if(!choices.length)choices=exhaustedChoices();selected=0}
function applyUpgrade(u){const [type,key]=u;if(type==='weapon'){let w=weapons[key];w.level++;if(w.level%2===0)w.shots++;else w.cd*=.87}else if(type==='item'){let i=items[key];i.level++;if(key==='hp'){player.max+=10;player.hp=Math.min(player.max,player.hp+10)}else if(key==='speed')player.speed*=1.12;else if(key==='magnet')player.magnet*=1.3;else if(key==='armor')player.armor+=.08;else if(key==='haste')for(const w of Object.values(weapons))w.cd*=.9;else if(key==='power'){}else if(key==='growth')player.growth+=.1;else if(key==='luck')player.luck+=.03;else if(key==='regen')player.regen+=.4;else if(key==='duration')player.duration*=1.12;else if(key==='pierce')player.pierce++;else if(key==='crit')player.crit+=.05;else if(key==='velocity')player.velocity*=1.12;else if(key==='radius')player.radius*=1.1}else if(type==='food'){player.hp=Math.min(player.max,player.hp+player.max*.15);bsPushText(player.x,player.y-12,.7,'+15% HP',C.green);beep(980,.14,'triangle',.12)}else if(type==='coins'){saved.coins+=coinGain(10);save();beep(760,.09,'square',.1)}else if(type==='tempMagnet'){player.magnetBoost=10;bsPushText(player.x,player.y-22,2,'MAGNET MAYHEM!',C.cyan);beep(1240,.16,'square',.12)}else if(type==='evolve'){let w=weapons[key];w.evolved=true;if(!runEvos.includes(key))runEvos.push(key);w.damage*=2;w.shots+=2;w.cd*=.72;bsPushText(player.x,player.y-22,2,`${u[2]}!`,C.yellow)}else {saved.coins+=coinGain(5);save()}noteEvolutionDiscoveries()}
function pick(u){applyUpgrade(u);scene='play';checkpoint();beep(1000,.08)}
function hurt(n){if(scene!=='play'||player.inv>0)return;player.hp-=n*(1-player.armor);bsRecordAppliedHit217();player.inv=.55;player.hit=.16;beep(80,.09,'sawtooth',.08);if(player.hp<=0){if(window.ByteSwarmCombatLab212?.onDeath?.())return;saved.coins+=coinGain(Math.floor(runScore/2));saved.best=Math.max(saved.best,Math.floor(time));saved.maxKills=Math.max(saved.maxKills||0,kills);buildRunSummary('defeat');localStorage.removeItem('byteSwarmRun');hasCheckpoint=false;scene='dead'}}

// ============================================================================
// MERGED FROM: src/modules/07-simulation.js
// ============================================================================
// Byte Swarm modular extraction: original lines 451-514.
// boss throw logic and base simulation update loop.

function bossEnemyThrowTick(dt){
 if(scene!=='play')return;
 for(const b of enemies){
  if(!b.boss||b.hp<=0)continue;
  b.throwT=(b.throwT??rand(4.5,7.5))-dt;

  if(b.grabbed){
   const g=b.grabbed;
   if(!enemies.includes(g)||g.hp<=0||g._bsSpawnId!==b.grabbedToken){b.grabbed=null;b.grabbedToken=0;b.throwT=rand(4.5,7.5);continue}
   g.grabT=(g.grabT||0)-dt;
   g.x=b.x+(b.face||1)*18;g.y=b.y-12;
   g.stun=Math.max(g.stun||0,.08);
   if(g.grabT<=0){
    let a=Math.atan2(player.y-b.y,player.x-b.x),speed=108;
    g.thrownT=1.7;g.throwHit=false;
    g.knockVX=Math.cos(a)*speed;g.knockVY=Math.sin(a)*speed;
    b.grabbed=null;b.grabbedToken=0;b.throwT=rand(5,8);
    bossCall('BOOP.',.42,C.orange);beep(115,.08,'square',.08)
   }
   continue
  }

  if(b.throwT<=0){
   let candidates=enemies.filter(e=>e!==b&&!e.boss&&!e.elite&&e.hp>0&&!e.thrownT&&dist(e,b)<180);
   if(!candidates.length)candidates=enemies.filter(e=>e!==b&&!e.boss&&!e.elite&&e.hp>0&&!e.thrownT).sort((a,c)=>dist(a,b)-dist(c,b)).slice(0,4);
   if(candidates.length){
    let g=candidates[Math.floor(Math.random()*candidates.length)];
    b.grabbed=g;b.grabbedToken=g._bsSpawnId;g.grabT=.55;g.knockVX=g.knockVY=0;
    bossCall('GRAB!',.38,C.yellow)
   }else b.throwT=1.5
  }
 }

 for(const e of enemies){
  if(!(e.thrownT>0))continue;
  e.thrownT=Math.max(0,e.thrownT-dt);
  if(!e.throwHit&&dist(e,player)<e.r+player.r+3){
   e.throwHit=true;hurt(12+stage*.35,e);
   let dx=e.x-player.x,dy=e.y-player.y,q=Math.hypot(dx,dy)||1;
   e.knockVX+=dx/q*55;e.knockVY+=dy/q*55
  }
 }
}

// Shared by normal gameplay and the isolated local boss-test arena.
function bsUpdateEnemyMovement(dt){
 if(typeof bsEnemyAiTick178==='function')bsEnemyAiTick178();
 const knockDecay178=Math.pow(.035,dt),enemyMult178=enemySpeedMultiplier();
 for(const e of enemies){const plan178=typeof bsEnemyAiPlan178==='function'?bsEnemyAiPlan178(e):null;let a=plan178?0:e.confused>0?(e.confuseAngle||0)+Math.sin(time*7+(e.wiggle||0))*1.15:Math.atan2(player.y-e.y,player.x-e.x),gyro=e.type==='boss'&&e.bossId===1,spin=gyro&&e.bsGyroState==='spin',moveAngle=a+(spin?Math.sin((e.bsGyroClock||0)*5)*.9:0),mx=plan178?plan178.nx:Math.cos(moveAngle),my=plan178?plan178.ny:Math.sin(moveAngle),moveSpeed=(e.stun>0?0:e.speed)*(e.type==='scooterElite'&&e.rush>0?3.25:1)*(gyro?(spin?3:e.bsGyroState==='recover'?.35:.15):1)*enemyMult178;if(Math.abs(mx)>.02)e.face=mx>=0?1:-1;e.x+=mx*moveSpeed*dt+(e.knockVX||0)*dt;e.y+=my*moveSpeed*dt+(e.knockVY||0)*dt;e.knockVX=(e.knockVX||0)*knockDecay178;e.knockVY=(e.knockVY||0)*knockDecay178;e.hit=Math.max(0,e.hit-dt);if(e.type==='poopSage')poopBoss(e,dt);else if(e.type==='boss')patternBoss(e,dt);else if(e.type==='storeElite'){e.shot-=dt;if(e.shot<=0){storeVolley(e);e.shot=1.18}}else if(e.type==='scooterElite'){e.rush=Math.max(0,e.rush-dt);e.shot-=dt;if(e.shot<=0){e.rush=.62;e.shot=3.4;bossCall('SCOOTER RUSH!',.55,C.yellow);beep(94,.12,'sawtooth',.1)}}else if(e.type==='knifeElite'){e.stab=Math.max(0,e.stab-dt);e.shot-=dt;if(e.shot<=0){e.stab=.28;let z=Math.atan2(player.y-e.y,player.x-e.x);{let s=bsPoolTake('enemyShot');s.x=e.x;s.y=e.y-3;s.vx=Math.cos(z)*142;s.vy=Math.sin(z)*142;s.r=4;s.life=1.45;s.type='knifeShot';s.spin=z;bsAnnotateEnemyShot(s,e);enemyShots.push(s)};e.shot=1.02;beep(330,.06,'square',.07)}}else {e.shot-=dt;if(e.boss&&e.shot<=0){e.shot=1.25;let a0=Math.atan2(player.y-e.y,player.x-e.x);for(let i=-1;i<=1;i++){let z=a0+i*.22;{let s=bsPoolTake('enemyShot');s.x=e.x;s.y=e.y;s.vx=Math.cos(z)*92;s.vy=Math.sin(z)*92;s.r=5;s.life=1.7;s.type=e.type==='ceo'?'ram':'shot';s.spin=0;bsAnnotateEnemyShot(s,e);enemyShots.push(s)}}beep(170,.07,'sawtooth',.05)}}if(dist(e,player)<e.r+player.r)hurt(e.damage,e)}
}
function bsUpdateEnemyProjectiles(dt){
for(const s of enemyShots){if(s.type==='poop'&&s.turn){let z=Math.atan2(s.vy,s.vx)+s.turn*dt,speed=Math.hypot(s.vx,s.vy);s.vx=Math.cos(z)*speed;s.vy=Math.sin(z)*speed}if(s.type==='bossShot'&&(s.style==='homing'||s.bsHoming)){let z=Math.atan2(player.y-s.y,player.x-s.x),speed=Math.hypot(s.vx,s.vy),current=Math.atan2(s.vy,s.vx),limit=(s.bsHoming||1.7)*dt,turn=Math.max(-limit,Math.min(limit,z-current));s.vx=Math.cos(current+turn)*speed;s.vy=Math.sin(current+turn)*speed}if(s.type==='bossShot'&&s.bsTurn){let z=Math.atan2(s.vy,s.vx)+s.bsTurn*dt,speed=Math.hypot(s.vx,s.vy);s.vx=Math.cos(z)*speed;s.vy=Math.sin(z)*speed}s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;s.spin=(s.spin||0)+dt*(s.type==='poop'?16:12);if(dist(s,player)<s.r+player.r){s.life=0;hurt(Number.isFinite(+s.damage)?+s.damage:(s.type==='ram'?14:s.type==='poop'?(s.fanned?15:10):s.type==='storeShot'?13:s.type==='knifeShot'?14:12),s)}}bsPoolCompact('enemyShot',enemyShots,s=>s.life>0);
}

function update(dt){if(scene==='victory')return;if(scene!=='play')return;time+=dt;bsBossLockFlashTick(dt);player.hp=Math.min(player.max,player.hp+player.regen*dt);if(time>=900&&!finalSummoned){finalSummoned=true;boss()}checkpointClock+=dt;if(checkpointClock>15){checkpointClock=0;checkpoint()}banner=Math.max(0,banner-dt);shake=Math.max(0,shake-dt*18);player.magnetBoost=Math.max(0,(player.magnetBoost||0)-dt);let movement=bsMovementVector199(),dx=movement.x,dy=movement.y;{let q0=bsPlayerStatusInput(dx,dy);bsRequire(q0&&Number.isFinite(q0.x)&&Number.isFinite(q0.y),'Player status input transform returned invalid data','status');dx=q0.x;dy=q0.y}player.move=dx||dy?1:0;if(dx)player.face=dx>0?1:-1;if(dx||dy){let q=Math.hypot(dx,dy),sm=bsPlayerStatusSpeedMult();player.x+=dx/q*player.speed*sm*dt;player.y+=dy/q*player.speed*sm*dt}resolvePlayerDecorCollision((((stage%20)+20)%20)+1);bsSyncWorldCamera192();player.inv=Math.max(0,player.inv-dt);player.hit=Math.max(0,(player.hit||0)-dt);
 if(time>=nextBoss&&time<900){minuteElite();nextBoss+=60}
 spawn-=dt;if(spawn<=0){enemy();let baseSpawn=Math.max(.09,.58-time*.005),spawnRate=typeof bsSpawnRateMultiplier221==='function'?bsSpawnRateMultiplier221():1;spawn=baseSpawn/Math.max(.25,spawnRate)}lootSpawn-=dt;if(lootSpawn<=0)lootSpawn=rand(8,15)
 for(const w of Object.values(weapons))if(w.level){w.t-=dt;if(w.t<=0){if(typeof bsPlayerCanFire!=='function'||bsPlayerCanFire())shoot(w);w.t=w.cd}}
 bsUpdateBombThrowQueue(dt);
 for(const e of enemies){
  if(bsCrowdControlImmune(e)){e.slow=0;e.stun=0;e.confused=0;e.knockVX=0;e.knockVY=0}
  if(e.slow>0){e.slow=Math.max(0,e.slow-dt);e.speed*=.55;e.slowed=true}
  if(e.stun>0)e.stun=Math.max(0,e.stun-dt);
  if(e.confused>0)e.confused=Math.max(0,e.confused-dt);
  if(e.burn>0){e.burn=Math.max(0,e.burn-dt);e.burnTick=(e.burnTick||0)-dt;if(e.burnTick<=0){e.burnTick=.5;bsDotDamageTick=true;damage(e,2,C.orange,false,e.burnSource||null);bsDotDamageTick=false}}
  if(e.poison>0){e.poison=Math.max(0,e.poison-dt);e.poisonTick=(e.poisonTick||0)-dt;if(e.poisonTick<=0){e.poisonTick=.7;bsDotDamageTick=true;damage(e,1.5,'#9d65d8',false,e.poisonSource||null);bsDotDamageTick=false}}
 }
 bsUpdateEnemyMovement(dt);
 bsRebuildEnemySpatialHash();
 function bsSawHitMap288(b){
 if(!(b.bsSawHitCd288 instanceof Map))b.bsSawHitCd288=new Map();
 return b.bsSawHitCd288
}
const bsSawDiag288={contacts:0,hits:0,blocked:0,last:null};
function bsOrbitDamageGate288(b,e){
 if(b.type!=='orb')return true;
 if(b.asset!=='saw')return !(b.hit>0);
 bsSawDiag288.contacts++;
 const key=e?._bsSpawnId??e;
 const until=bsSawHitMap288(b).get(key)||0;
 const now=time||0;
 if(until>now){
  bsSawDiag288.blocked++;
  return false
 }
 return true
}
function bsOrbitDamageMark288(b,e){
 if(b.asset!=='saw'){
  b.hit=.22;
  return
 }
 const key=e?._bsSpawnId??e;
 bsSawHitMap288(b).set(key,(time||0)+.08);
 bsSawDiag288.hits++;
 bsSawDiag288.last={
  bullet:b._bsSpawnId??null,
  enemy:key,
  x:b.x,
  y:b.y,
  damage:b.damage,
  time:time||0
 };
 if((bsSawDiag288.hits&7)===1){
  bsRuntime.diagnostics?.sample?.(
   'buzzsaw:contact-288',
   {
    contacts:bsSawDiag288.contacts,
    hits:bsSawDiag288.hits,
    blocked:bsSawDiag288.blocked,
    last:{...bsSawDiag288.last}
   }
  )
 }
}

 for(const b of bullets){
  if(b.type!=='orb'&&!b.bsTether&&(b.x<camX||b.y<camY||b.x>camX+W||b.y>camY+H)){b.life=0;b.exploded=true;continue}
  b.life-=dt;b.spin+=dt*(Number.isFinite(+b.orbitSpeed)?+b.orbitSpeed:12);
  if(b.asset==='bomb'&&b.arcDuration>0){
   b.arcAge=Math.min(b.arcDuration,(b.arcAge||0)+dt);
   let at=Math.max(0,Math.min(1,b.arcAge/b.arcDuration));
   b.arcY=4*(b.arcHeight||0)*at*(1-at)
  }
  const explosive=bsIsExplosiveProjectile(b);
  if(explosive&&b.life<=0){bsDetonateProjectile(b);continue}
  if(b.type==='orb'){let rr=Number.isFinite(+b.orbitRadius)?+b.orbitRadius:31;b.x=player.x+Math.cos(b.spin)*rr;b.y=player.y+Math.sin(b.spin)*rr;b.hit-=dt}
  else{b.x+=b.vx*dt;b.y+=b.vy*dt}
  if(b.type!=='orb'&&!b.bsTether&&(b.x<camX||b.y<camY||b.x>camX+W||b.y>camY+H)){b.life=0;b.exploded=true;continue}
  if(b.bsVisualOnly)continue;
  for(const e of bsWeaponCandidates245(b.x,b.y,48+(b.r||0)+(b.bsBeamLength212||0))){
   if(!(e.hp>0)|| (b.targetBoss&&e!==b.targetBoss) || b.hits?.includes(e) || !bsReviewHits212(b,e) || !bsOrbitDamageGate288(b,e))continue;
   if(explosive){bsDetonateProjectile(b,b.x,b.y);b.life=0;break}
   damage(e,b.damage,b.col,b.heal,b.asset);bsReviewImpact212(b,e);
   if(b.type==='orb')bsOrbitDamageMark288(b,e);
   else{(b.hits||(b.hits=[])).push(e);if(b.pierce>0)b.pierce--;else{b.life=0;break}}
  }
  if(b.life<=0)continue;
  for(const l of loot)if(l.type==='crate'&&!l.eliteStash&&!b.bsCrateHits212?.includes(l)&&dist(l,b)<11){
   l.hp--;l.hit=.12;if(b.evo&&['saw','orb'].includes(b.asset))bsReviewBurst212(l.x,l.y,'#fff5ac',8);
   (b.bsCrateHits212||(b.bsCrateHits212=[])).push(l);
   if(l.hp<=0){l.type='coin';l.life=12;l.coinValue=25;beep(520,.08,'square',.09);if(Math.random()<.12){l.type='food';l.life=15;delete l.coinValue}}
   break
  }
 }
 for(const e of enemies)if(e.slowed){e.speed/=.55;e.slowed=false}
 bsPoolCompact('enemy',enemies,e=>e.hp>0);bsPoolCompact('bullet',bullets,b=>b.life>0);bsUpdateEnemyProjectiles(dt);
 let bsGemXp=0,bsGemPeak=0,bsGemWrite=0,bsMagnetRange=player.magnet*(player.magnetBoost>0?20:1),bsMagnetSq=bsMagnetRange*bsMagnetRange,bsPull=player.magnetBoost>0?11:5;
 for(let gi=0;gi<gems.length;gi++){let g=gems[gi];if(!g)continue;if(g.taken){bsPoolRelease('gem',g);continue}let dx=player.x-g.x,dy=player.y-g.y,d2=dx*dx+dy*dy;if(d2<bsMagnetSq){g.x+=dx*dt*bsPull;g.y+=dy*dt*bsPull}if(d2<81){g.taken=true;bsGemXp+=g.v;bsGemPeak=Math.max(bsGemPeak,g.v);bsPoolRelease('gem',g);continue}gems[bsGemWrite++]=g}gems.length=bsGemWrite;if(bsGemXp>0)gain(bsGemXp);bsRebuildGemSpatialHash();for(const l of loot){l.life=(l.life||99)-dt;l.hit=Math.max(0,(l.hit||0)-dt);if(l.type!=='crate'||l.eliteStash)bsPullPickup212(l,dt);if(l.eliteStash&&dist(l,player)<18){l.taken=true;saved.coins+=coinGain(100);save();bsPushText(player.x,player.y-18,.9,'+100 COINS',C.yellow);chestLeft=Math.floor(rand(1,3));chestChoices();scene='chest';bossCall(`${chestLeft} ELITE CORE${chestLeft===1?'':'S'} SECURED · +100 COINS`,1.2,C.yellow);beep(1046,.16)}else if(l.type!=='crate'&&dist(l,player)<12){if(l.type==='food'){player.hp=Math.min(player.max,player.hp+player.max*.15);bsPushText(player.x,player.y-12,.7,'+15% HP',C.green);beep(980,.14,'triangle',.12)}else if(l.type==='magnet')applyUpgrade(['tempMagnet']);else if(l.type==='firewall')flameWipe();else{let coins=l.coinValue||coinPickupValue();saved.coins+=coinGain(coins);save();bsPushText(player.x,player.y-12,.7,`+${coins} COINS`,C.yellow);beep(760,.09,'square',.1)}l.taken=true}}bsCompactInPlace(loot,l=>!l.taken&&l.life>0);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}bsPoolCompact('particle',particles,p=>p.t>0);for(const ring of rings){
  ring.life-=dt;const age=ring.maxLife-ring.life,p=Math.max(0,Math.min(1,age/ring.maxLife));
  if(ring.ringKind==='phase'||ring.ringKind==='voidphase'){
   ring.x=player.x;ring.y=player.y;let q=ring.dir<0?1-p:p,rad=Math.max(3,ring.radius*(.08+.92*q));ring.drawRadius=rad;
   for(const e of bsWeaponTargets245())if(e.hp>0&&!(ring.hitList||[]).includes(e)){let dx=e.x-ring.x,dy=e.y-ring.y,d=Math.hypot(dx,dy);if(Math.abs(d-rad)<(ring.edge||5)+e.r*.45){ring.hitList.push(e);damage(e,ring.damage,ring.col,false,ring.key)}}
   if(ring.ringKind==='voidphase'&&Math.random()<dt*18){let a=Math.random()*Math.PI*2;bsPushParticle(ring.x+Math.cos(a)*rad,ring.y+Math.sin(a)*rad,rand(-3,3),rand(-3,3),.45,'#8f45ff')}
  }else if(ring.ringKind==='firepool'){
   ring.tick-=dt;if(ring.tick<=0){ring.tick=.24;for(const e of bsWeaponTargets245())if(e.hp>0){let dx=e.x-ring.x,dy=e.y-ring.y;if(dx*dx+dy*dy<ring.radius*ring.radius)damage(e,ring.damage,ring.col,false,'flame')}}
  }else if(ring.ringKind==='vine'){
   ring.drawLength=ring.radius*Math.min(1,p*1.35);let ex=ring.x+Math.cos(ring.angle+Math.sin(age*7+ring.seed)*.28)*ring.drawLength,ey=ring.y+Math.sin(ring.angle+Math.sin(age*6+ring.seed)*.28)*ring.drawLength;
   for(const e of bsWeaponTargets245())if(e.hp>0&&!(ring.hitList||[]).includes(e)){let vx=ex-ring.x,vy=ey-ring.y,l2=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((e.x-ring.x)*vx+(e.y-ring.y)*vy)/l2)),px=ring.x+vx*t,py=ring.y+vy*t,dx=e.x-px,dy=e.y-py;if(dx*dx+dy*dy<(e.r+5)*(e.r+5)){ring.hitList.push(e);damage(e,ring.damage,ring.col,false,'rose')}}
   if(Math.random()<dt*20)bsPushParticle(ex,ey,rand(-7,7),rand(-8,5),.55,'#ff72ba')
  }else if(ring.ringKind==='spore'){
   if(p<.34){let t=p/.34;ring.x+=(ring.tx-ring.x)*Math.min(1,dt*10);ring.y+=(ring.ty-ring.y)*Math.min(1,dt*10);ring.drawRadius=3+4*t}else{let t=(p-.34)/.66;ring.drawRadius=ring.radius*(.25+.75*Math.min(1,t*2));ring.tick=(ring.tick||0)-dt;if(ring.tick<=0){ring.tick=.28;for(const e of bsWeaponTargets245())if(e.hp>0){let dx=e.x-ring.x,dy=e.y-ring.y;if(dx*dx+dy*dy<ring.drawRadius*ring.drawRadius)damage(e,ring.damage,ring.col,false,'mushroom')}}if(Math.random()<dt*24)bsPushParticle(ring.x+rand(-ring.drawRadius,ring.drawRadius),ring.y+rand(-ring.drawRadius,ring.drawRadius),rand(-2,2),rand(-6,1),.6,Math.random()<.5?'#d6e85b':'#8eaa3e')}
  }
 }bsPoolCompact('ring',rings,ring=>ring.life>0);for(const q of texts){q.y-=dt*15;q.t-=dt}bsPoolCompact('text',texts,q=>q.t>0);if(bossCallout){bossCallout.t-=dt;if(bossCallout.t<=0)bossCallout=null}
}

// ============================================================================
// MERGED FROM: src/modules/08-render-core.js
// ============================================================================
// Byte Swarm modular extraction: original lines 515-735.
// entity art, stage/world rendering, shadows, indicators, gameplay HUD.

function panel(py,ph){rect(45,py,390,ph,C.ink);x.strokeStyle=C.blue;x.lineWidth=2;x.strokeRect(45,py,390,ph)}
function drawArtShot(b){let sprite=weaponSprites[b.asset],size=b.type==='orb'?18:b.type==='axe'?16:13;bsRequire(sprite,`Missing projectile sprite mapping: ${b.asset}`,'render');let arcY=b.asset==='bomb'?(b.arcY||0):0,aimed=Object.prototype.hasOwnProperty.call(weaponFacing,b.asset),turn=aimed?(b.angle||0)+weaponFacing[b.asset]:0,spinAsset=b.type==='axe'||b.asset==='bone'||b.asset==='cross'||b.asset==='bomb';if(b.evo)size*=1.35;if(b.asset==='bomb'){let sh=Math.max(2,5-arcY*.08);x.save();x.globalAlpha=.22;x.fillStyle=C.ink;x.beginPath();x.ellipse(b.x,b.y+2,sh,Math.max(1,sh*.42),0,0,Math.PI*2);x.fill();x.restore()}x.save();x.translate(b.x,b.y-arcY);x.rotate(b.type==='orb'?b.spin:turn+(spinAsset?b.spin:0));if(b.evo){x.shadowColor=b.col;x.shadowBlur=8}x.drawImage(weaponArt[sprite[0]],sprite[1]%3*512,Math.floor(sprite[1]/3)*512,512,512,-size/2,-size/2,size,size);x.restore()}
function drawShot(b){bsRequire(weaponArtReady,'Weapon atlases are unavailable','render');drawArtShot(b)}
function drawItemIcon(key,px,py,size=14){const id=itemSprites[key];bsRequire(items[key],`Unknown item icon key: ${key}`,'render');bsRequire(id!==undefined,`Missing item sprite mapping: ${key}`,'render');bsRequire(itemArtReady,'Item atlas is unavailable','render');x.drawImage(itemArt,id%3*512,Math.floor(id/3)*512,512,512,px-size/2,py-size/2,size,size)}
function drawArtHero(){bsRequire(art.charactersReady,'Character atlas is unavailable','render');let squish=player.move?Math.sin(time*16)*.075:Math.sin(time*4)*.025,face=player.face||1,jx=player.hit>0?Math.sin(performance.now()*.18)*2.2:0,jy=player.hit>0?Math.cos(performance.now()*.21)*1.2:0;x.save();x.translate(player.x+jx,player.y-10+jy);x.scale(face*(1+squish),1-squish);x.drawImage(art.characters,0,0,512,512,-19,-25,38,50);x.restore()}

function minuteEliteSourceRect(id){
 bsRequire(minuteEliteArtReady&&minuteEliteArt.naturalWidth>0,'Minute elite atlas is not ready','render');bsRequire(Number.isInteger(id)&&id>=0&&id<4,`Invalid minute elite sprite id: ${id}`,'render');
 let cw=minuteEliteArt.width/2,ch=minuteEliteArt.height/2,sx=(id%2)*cw,sy=Math.floor(id/2)*ch;
 let a=spriteCellMeasure(minuteEliteArt,sx,sy,cw,ch),padX=cw*.015,padY=ch*.02;
 let l=Math.max(0,a.left*cw-padX),t=Math.max(0,a.top*ch-padY),
     r=Math.min(cw,a.right*cw+padX),b=Math.min(ch,a.bottom*ch+padY);
 return{sx:sx+l,sy:sy+t,sw:Math.max(1,r-l),sh:Math.max(1,b-t)}
}
function drawMinuteElite(e,squish){let id={storeElite:0,knifeElite:1,bikeElite:2,scooterElite:3}[e.type];bsRequire(id!==undefined,`Unknown minute elite type: ${e.type}`,'render');bsRequire(minuteEliteArtReady,'Minute elite atlas is unavailable','render');let stab=e.type==='knifeElite'?1+(e.stab||0)*1.5:1,rush=e.type==='scooterElite'&&e.rush>0,w=e.type==='bikeElite'?92:e.type==='scooterElite'?76:68,h=e.type==='knifeElite'?68:w*2/3,face=facingScale(e,stage1MinuteEliteFacing[id]),src=minuteEliteSourceRect(id);x.save();x.translate(e.x+(rush?5:0)*face,e.y-11);x.scale(face*stab/(1+squish),(1+squish)/Math.sqrt(stab));x.drawImage(minuteEliteArt,src.sx,src.sy,src.sw,src.sh,-w/2,-h/2,w,h);x.restore()}
function drawArtBug(e){
 let wiggle=e.wiggle||0,squish=Math.sin(time*(e.type==='skitter'?14:7)+wiggle)*.045;
 if(e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite'){drawMinuteElite(e,squish);return}
 if(e.type==='boss'){
  bsRequire(bsBossArtReadyForId(e.bossId),`Boss atlas is unavailable for boss ${e.bossId}`,'render');
  bsRequire(Number.isInteger(e.bossId)&&e.bossId>=0&&e.bossId<18,`Invalid boss id: ${e.bossId}`,'render');
  let id=e.bossId%6,cx=id%3,cy=Math.floor(id/3),img=[art.bosses,art.bosses2,art.bosses3][Math.floor(e.bossId/6)],pulse=1+Math.sin(time*5+wiggle)*.055;
  bsRequire(img&&img.complete&&img.naturalWidth>0,`Boss atlas mapping unavailable for boss ${e.bossId}`,'render');
  x.save();x.translate(e.x,e.y-8);x.scale((e.bossId<6?facingScale(e,bossAtlasFacing[e.bossId]):1)*pulse/(1+squish),pulse*(1+squish));x.drawImage(img,cx*512,cy*512,512,512,-39,-39,78,78);x.restore();return
 }
 bsRequire(e.type==='ceo'||e.type==='poopSage',`No explicit enemy art renderer for type: ${e.type}`,'render');
 bsRequire(art.charactersReady,'Character atlas is unavailable','render');
 let cell=e.type==='ceo'?[1,1,56,62,-9]:[2,1,64,69,-13],sourceY=e.type==='poopSage'?520:cell[1]*512,sourceH=e.type==='poopSage'?504:512;
 x.save();x.globalAlpha=1;x.translate(e.x,e.y+cell[4]);x.scale(1/(1+squish),1+squish);x.drawImage(art.characters,cell[0]*512,sourceY,512,sourceH,-cell[2]/2,-cell[3]/2,cell[2],cell[3]);x.restore()
}
function bgHash(ix,iy,seed=0){let v=Math.sin(ix*127.1+iy*311.7+seed*74.7)*43758.5453123;return v-Math.floor(v)}
function drawTiledStageFloor(img,tileIndex,screenTile=160){
 let cols=3,rows=2,cellW=Math.floor(img.width/cols),cellH=Math.floor(img.height/rows),sx=(tileIndex%cols)*cellW,sy=Math.floor(tileIndex/cols)*cellH,
     offX=((camX%screenTile)+screenTile)%screenTile,offY=((camY%screenTile)+screenTile)%screenTile;
 for(let dx=-screenTile;dx<W+screenTile;dx+=screenTile)for(let dy=-screenTile;dy<H+screenTile;dy+=screenTile)
  x.drawImage(img,sx,sy,cellW,cellH,Math.floor(dx-offX),Math.floor(dy-offY),screenTile+1,screenTile+1)
}
// Collision hook populated by the stage-PCG system after its deterministic prop field exists.
// The retired universal wall grid no longer owns rendering, rotation, scaling, or collision.
function resolvePlayerDecorCollision(){}
function drawBackground(){
 let stageIndex=((stage%20)+20)%20,atlasIndex=Math.floor(stageIndex/6),tileIndex=stageIndex%6,img=stageTileAtlases[atlasIndex];
 bsRequire(img,`Missing stage atlas mapping for stage ${stageIndex+1}`,'render');
 bsRequire(bsStageTileReady(stageIndex),`Stage ${stageIndex+1} environment atlas is unavailable`,'render');
 rect(0,0,W,H,C.night);
 x.save();x.globalCompositeOperation='source-over';x.globalAlpha=1;x.imageSmoothingEnabled=false;drawTiledStageFloor(img,tileIndex,160);x.restore();
 bsDrawReactiveGround()
}
function enemyFeet(e){if(e.type==='boss')return e.y+25;if(e.type==='storeElite')return e.y+22;if(e.type==='ceo')return e.y+8;if(e.type==='poopSage')return e.y+9;if(e.type==='tank')return e.y+10;if(e.type==='skitter')return e.y+13;return e.y+11}
const spriteMeasureCache=new WeakMap(),spriteProbe=document.createElement('canvas'),spriteProbeX=spriteProbe.getContext('2d',{willReadFrequently:true});
const groundAnchorOverrides={
 // Optional art-direction overrides. Keys are top-to-bottom, left-to-right.
 // Example: 'stage-01.1':0.86 means top-left cell ground line is 86% down its visible draw rect.
};
function spriteCellMeasure(img,sx,sy,sw,sh){
 bsRequire(img&&img.complete&&img.naturalWidth>0&&sw>0&&sh>0,'Invalid sprite-cell measurement input','render');
 let byImage=spriteMeasureCache.get(img);if(!byImage){byImage=new Map();spriteMeasureCache.set(img,byImage)}
 let key=`${sx},${sy},${sw},${sh}`,cached=byImage.get(key);if(cached)return cached;
 let scale=Math.min(1,160/sw,160/sh),pw=Math.max(1,Math.round(sw*scale)),ph=Math.max(1,Math.round(sh*scale));
 spriteProbe.width=pw;spriteProbe.height=ph;spriteProbeX.clearRect(0,0,pw,ph);spriteProbeX.drawImage(img,sx,sy,sw,sh,0,0,pw,ph);
 let data;try{data=spriteProbeX.getImageData(0,0,pw,ph).data}catch(err){bsRuntime.fatal('render:sprite-measure',err)}
 let minX=pw,minY=ph,maxX=-1,maxY=-1,rowCounts=new Uint16Array(ph);
 for(let y=0;y<ph;y++)for(let x0=0;x0<pw;x0++){
  if(data[(y*pw+x0)*4+3]>24){
   rowCounts[y]++;if(x0<minX)minX=x0;if(x0>maxX)maxX=x0;if(y<minY)minY=y;if(y>maxY)maxY=y
  }
 }
 bsRequire(maxX>=0,'Mapped sprite cell is fully transparent','render');
 let visibleW=Math.max(1,maxX-minX+1),solidThreshold=Math.max(2,Math.round(visibleW*.08)),groundY=maxY;
 // Ignore isolated dangling/glow pixels: choose the lowest row that has meaningful sprite mass,
 // allowing a 1-row gap for feet/wheels/legs.
 for(let y=maxY;y>=minY;y--){
  let mass=rowCounts[y]+(y>minY?rowCounts[y-1]:0);
  if(mass>=solidThreshold){groundY=y;break}
 }
 let m={left:minX/pw,top:minY/ph,right:(maxX+1)/pw,bottom:(maxY+1)/ph,ground:(groundY+.5)/ph};
 byImage.set(key,m);return m
}
function transformedSpriteBounds(img,sx,sy,sw,sh,cx,cy,w,h,scaleX=1,scaleY=1,overrideKey=null){
 let a=spriteCellMeasure(img,sx,sy,sw,sh),groundNorm=overrideKey&&groundAnchorOverrides[overrideKey]!=null?groundAnchorOverrides[overrideKey]:a.ground;
 let l=(a.left-.5)*w*scaleX,r=(a.right-.5)*w*scaleX,t=(a.top-.5)*h*scaleY,b=(a.bottom-.5)*h*scaleY,g=(groundNorm-.5)*h*scaleY;
 let left=cx+Math.min(l,r),right=cx+Math.max(l,r),top=cy+Math.min(t,b),bottom=cy+Math.max(t,b),ground=cy+g;
 return{left,right,top,bottom,ground,width:right-left,height:bottom-top}
}
function enemyVisualBounds(e){
 let wiggle=e.wiggle||0,squish=Math.sin(time*(e.type==='skitter'?14:7)+wiggle)*.045;
 if(e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite'){
  let id={storeElite:0,knifeElite:1,bikeElite:2,scooterElite:3}[e.type],stab=e.type==='knifeElite'?1+(e.stab||0)*1.5:1,rush=e.type==='scooterElite'&&e.rush>0,w=e.type==='bikeElite'?92:e.type==='scooterElite'?76:68,h=e.type==='knifeElite'?68:w*2/3,src=minuteEliteSourceRect(id);
  return transformedSpriteBounds(minuteEliteArt,src.sx,src.sy,src.sw,src.sh,e.x+(rush?5:0),e.y-11,w,h,stab/(1+squish),(1+squish)/Math.sqrt(stab),`elite.${id+1}`)
 }
 if(e.type==='boss'){
  bsRequire(bsBossArtReadyForId(e.bossId),`Boss atlas is unavailable for boss ${e.bossId}`,'render');
  let id=e.bossId%6,img=[art.bosses,art.bosses2,art.bosses3][Math.floor(e.bossId/6)],pulse=1+Math.sin(time*5+wiggle)*.055,bossSheet=Math.floor(e.bossId/6)+1;
  bsRequire(img&&img.complete&&img.naturalWidth>0,`Boss atlas mapping unavailable for boss ${e.bossId}`,'render');
  return transformedSpriteBounds(img,(id%3)*512,Math.floor(id/3)*512,512,512,e.x,e.y-8,78,78,pulse,pulse,`boss-${bossSheet}.${id+1}`)
 }
 if(e.type==='ceo')return transformedSpriteBounds(art.characters,512,512,512,512,e.x,e.y-9,56,62,1/(1+squish),1+squish,'character.ceo');
 if(e.type==='poopSage')return transformedSpriteBounds(art.characters,1024,520,512,504,e.x,e.y-13,64,69,1/(1+squish),1+squish,'character.poopSage');
 bsRequire(bsStageEnemyReady(stage)&&stageEnemyArt[stage],`Stage enemy atlas unavailable for stage ${stage+1}`,'render');
 let img=stageEnemyArt[stage],id=e.artId||0,src=stageEnemySourceRect(img,stage,id),size=e.type==='tank'?40:e.type==='skitter'?32:35;
 let tf=stageFacingTransform(e,stage,id,squish);
 return transformedSpriteBounds(img,src.sx,src.sy,src.sw,src.sh,e.x,e.y,size,size,tf.sx,tf.sy,`stage-${String(stage+1).padStart(2,'0')}.${id+1}`)
}
function playerVisualBounds(){
 let squish=player.move?Math.sin(time*16)*.075:Math.sin(time*4)*.025;
 return transformedSpriteBounds(art.characters,0,0,512,512,player.x,player.y-10,38,50,1+squish,1-squish,'character.player')
}
function crateVisualBounds(l){
 bsRequire(art.chestReady&&art.chest.width>0&&art.chest.height>0,'Chest atlas is unavailable','render');
 return transformedSpriteBounds(art.chest,0,0,art.chest.width,art.chest.height,l.x,l.y,36,36,1,1,'crate')
}
function drawShadowFromBounds(b,alpha=.5){
 let w=Math.max(1,b.width),h=Math.max(1,b.height),rx=Math.max(4,Math.min(30,w*.34)),ry=Math.max(1.5,Math.min(6,Math.max(rx*.22,h*.055))),cx=(b.left+b.right)/2,cy=b.ground-6;
 x.save();x.globalAlpha=alpha;x.fillStyle='#04050c';x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);x.fill();x.restore()
}
function bsWorldPointVisible(px,py,pad=64){return px>=camX-pad&&px<=camX+W+pad&&py>=camY-pad&&py<=camY+H+pad}
function bsWorldCircleVisible(px,py,r=0,pad=24){let q=Math.max(0,r)+pad;return px+q>=camX&&px-q<=camX+W&&py+q>=camY&&py-q<=camY+H}
const bsRenderVisibleEnemies=[];
function bsRefreshVisibleEnemies(){bsRenderVisibleEnemies.length=0;for(const e of enemies)if(bsWorldPointVisible(e.x,e.y,e.boss?110:80))bsRenderVisibleEnemies.push(e);return bsRenderVisibleEnemies}
function drawWorldShadows(){
 if(typeof bsEntityShadowsEnabled183==='function'?!bsEntityShadowsEnabled183():typeof bsShadowsEnabled==='function'&&!bsShadowsEnabled())return;
 for(const l of loot)if(l.type==='crate'&&bsWorldPointVisible(l.x,l.y,48))drawShadowFromBounds(crateVisualBounds(l),.5);
 for(const e of bsRenderVisibleEnemies)drawShadowFromBounds(enemyVisualBounds(e),.5);
 let pb=playerVisualBounds();pb.ground=player.y+10;
 drawShadowFromBounds(pb,.5)
}
function drawEnemyHealthBars(){
 for(const e of bsRenderVisibleEnemies){
  let minute=e.minuteElite||e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite';
  if((!minute&&!e.boss)||!(e.max>0)||e.hp<=0)continue;
  let b=enemyVisualBounds(e),boss=e.boss,w=Math.round(Math.max(24,Math.min(boss?62:50,b.width*(boss?.78:.74)))),h=boss?3:2,y=Math.round(b.top-(boss?7:5)),left=Math.round((b.left+b.right-w)/2),ratio=Math.max(0,Math.min(1,e.hp/e.max));
  rect(left-1,y-1,w+2,h+2,C.ink);rect(left,y,w,h,'#431d2a');rect(left,y,Math.round(w*ratio),h,boss?C.pink:C.orange)
 }
}
function bsGemPath(shape,s,ctx=x){
 ctx.beginPath();
 if(shape==='triangle'){ctx.moveTo(0,-s);ctx.lineTo(s*.92,s*.72);ctx.lineTo(-s*.92,s*.72)}
 else if(shape==='hexagon'){for(let i=0;i<6;i++){let a=-Math.PI/2+i*Math.PI/3,px=Math.cos(a)*s,py=Math.sin(a)*s;(i?ctx.lineTo(px,py):ctx.moveTo(px,py))}}
 else if(shape==='kite'){ctx.moveTo(0,-s*1.25);ctx.lineTo(s*.82,-s*.05);ctx.lineTo(0,s);ctx.lineTo(-s*.82,-s*.05)}
 else if(shape==='octagon'){for(let i=0;i<8;i++){let a=Math.PI/8+i*Math.PI/4,px=Math.cos(a)*s,py=Math.sin(a)*s;(i?ctx.lineTo(px,py):ctx.moveTo(px,py))}}
 else if(shape==='star'){for(let i=0;i<12;i++){let a=-Math.PI/2+i*Math.PI/6,r=i%2?s*.48:s,px=Math.cos(a)*r,py=Math.sin(a)*r;(i?ctx.lineTo(px,py):ctx.moveTo(px,py))}}
 else if(shape==='crystal'){ctx.moveTo(0,-s*1.35);ctx.lineTo(s*.72,-s*.48);ctx.lineTo(s*.62,s*.58);ctx.lineTo(0,s*1.18);ctx.lineTo(-s*.62,s*.58);ctx.lineTo(-s*.72,-s*.48)}
 else bsRuntime.fatal('gem',new Error(`Unknown gem shape: ${shape}`));
 ctx.closePath()
}
const BS_GEM_CELL191=20,BS_GEM_BAKE191=4;
const bsGemAtlas191=(()=>{
 const canvas=document.createElement('canvas'),cell=BS_GEM_CELL191*BS_GEM_BAKE191;
 canvas.width=cell*BS_GEM_VARIANTS.length;canvas.height=cell;
 const ctx=canvas.getContext('2d');bsRequire(ctx,'Static gem atlas context unavailable','gem');
 for(let i=0;i<BS_GEM_VARIANTS.length;i++){
  const def=BS_GEM_VARIANTS[i];
  ctx.setTransform(BS_GEM_BAKE191,0,0,BS_GEM_BAKE191,i*cell+cell/2,cell/2);
  ctx.fillStyle='#050b19';bsGemPath(def.shape,def.size+1.15,ctx);ctx.fill();
  ctx.fillStyle='#d9ffee';bsGemPath(def.shape,def.size+.35,ctx);ctx.fill();
  ctx.fillStyle=def.col;bsGemPath(def.shape,def.size,ctx);ctx.fill()
 }
 return canvas
})();
function drawGem(g){
 const def=BS_GEM_VARIANTS[g.gemTier];
 if(!def||def.key!==g.gem){bsRequire(false,`Invalid gem variant: ${g.gem}`,'gem');return}
 // One cached flat silhouette, one quad. No idle animation, facets or FX wrapper.
 const cell=BS_GEM_CELL191*BS_GEM_BAKE191;
 x.drawImage(bsGemAtlas191,g.gemTier*cell,0,cell,cell,g.x-BS_GEM_CELL191/2,g.y-BS_GEM_CELL191/2,BS_GEM_CELL191,BS_GEM_CELL191)
}
function drawIndicators(){for(const l of loot)if(l.type==='crate'&&(l.x<camX||l.x>camX+W||l.y<camY||l.y>camY+H)){let dx=l.x-player.x,dy=l.y-player.y,q=Math.max(Math.abs(dx)/(W/2-12),Math.abs(dy)/(H/2-28),1),px=W/2+dx/q,py=H/2+dy/q;x.save();x.translate(px,py);x.rotate(Math.atan2(dy,dx));x.strokeStyle=C.yellow;x.lineWidth=3;x.lineJoin='miter';x.beginPath();x.moveTo(-5,-5);x.lineTo(3,0);x.lineTo(-5,5);x.stroke();x.restore()}for(const e of enemies)if((e.elite||e.boss)&&(e.x<camX||e.x>camX+W||e.y<camY||e.y>camY+H)){bsRequire(dangerIndicatorArtReady,'Elite/boss danger indicator art is unavailable','render');let dx=e.x-player.x,dy=e.y-player.y,q=Math.max(Math.abs(dx)/(W/2-16),Math.abs(dy)/(H/2-34),1),px=W/2+dx/q,py=H/2+dy/q;x.drawImage(dangerIndicatorArt,px-10,py-10,20,20)}}
function drawElementStatus(e,type){
 if(type==='poison'){
  bsRequire(poisonDotArtReady,'Poison status art is unavailable','render');
  let size=14;x.drawImage(poisonDotArt,e.x-size/2,e.y-e.r-18,size,size);return
 }
 bsRequire(type==='fire'||type==='ice',`Unknown elemental status art type: ${type}`,'render');
 bsRequire(elementalEffectsArtReady,'Elemental effects atlas is unavailable','render');
 const cols=13,rows=6,cw=elementalEffectsArt.width/cols,ch=elementalEffectsArt.height/rows,row=type==='fire'?0:1,col=type==='fire'?4:5,size=12;
 x.drawImage(elementalEffectsArt,col*cw,row*ch,cw,ch,e.x-size/2,e.y-e.r-17,size,size)
}
// Keep boss-test visuals on the same projectile rendering path as a real run.
function bsDrawStoreShot212(s){bsRequire(s.kind==='cash'||s.kind==='bottle',`Unknown store projectile kind: ${s.kind}`,'render');x.save();x.translate(s.x,s.y);x.rotate(s.spin);if(s.kind==='cash'){rect(-6,-3,12,6,C.ink);rect(-5,-2,10,4,'#52734c');rect(-3,-3,8,2,'#80b86f');rect(-4,0,8,2,'#a7dc8b');rect(-1,-2,2,4,C.yellow)}else{rect(-3,-7,6,14,C.ink);rect(-2,-7,4,3,C.yellow);rect(-4,-3,8,9,C.orange);rect(-2,-2,4,7,C.red);pixel(0,5,2,C.yellow)}x.restore()}
function bsDrawEnemyShot212(s){if(s.type==='ram'){x.save();x.translate(s.x,s.y);x.rotate(s.spin);rect(-7,-3,14,6,C.green);rect(-5,-2,10,1,C.ink);rect(-4,1,3,1,C.yellow);rect(2,1,3,1,C.yellow);x.restore()}else if(s.type==='poop'){x.save();x.translate(s.x,s.y);x.rotate(s.spin);pixel(0,3,5,s.fanned?'#b87835':'#8a562f');pixel(0,-1,4,s.fanned?'#b87835':'#8a562f');pixel(0,-5,2,s.fanned?'#b87835':'#8a562f');pixel(-2,-5,0,C.ink);pixel(2,-5,0,C.ink);rect(-2,-1,4,1,C.ink);x.restore()}else if(s.type==='bossShot'&&Number.isInteger(s.bsBossArtId)){bsDrawBossProjectile171(s)}else if(s.type==='bossShot'){let styleIndex=bossDefs.findIndex(b=>b[1]===s.style);bsRequire(styleIndex>=0,`Unknown boss projectile style: ${s.style}`,'render');let n=['#d886ff','#ffb45f','#ff6ba6','#8f5cff','#9aff72','#69d7ff'][styleIndex%6];x.save();x.translate(s.x,s.y);x.rotate(s.spin);x.fillStyle=n;x.beginPath();x.arc(0,0,s.style==='bloom'?4:3,0,Math.PI*2);x.fill();x.strokeStyle=C.white;x.lineWidth=1;x.beginPath();x.arc(0,0,2,0,Math.PI*2);x.stroke();x.restore()}else if(s.type==='shot'||s.type==='knifeShot'){if(s.bsAssholeStatusShot){let col=s.bsAssholeCol;bsRequire(typeof col==='string'&&col.length>0,`Status projectile color missing for ${s.bsAssholeStatusKey}`,'render');x.save();x.translate(s.x,s.y);x.rotate((s.spin||0)+Math.PI/4);x.globalCompositeOperation='lighter';x.shadowColor=col;x.shadowBlur=7;x.fillStyle=col;x.fillRect(-3,-3,6,6);x.fillStyle=C.white;x.fillRect(-1,-1,2,2);x.restore()}else{pixel(s.x,s.y,s.r,C.pink);pixel(s.x,s.y,1,C.white)}}else if(s.type!=='storeShot')bsRequire(false,`Unknown enemy projectile render type: ${s.type}`,'render')}
function bsDrawEnemyProjectiles(){
for(const s of enemyShots)if(bsWorldPointVisible(s.x,s.y,24))bsDrawEnemyShot212(s);
}


function bsDrawGameplayHud266(){

 drawIndicators();

 rect(
  8,8,
  104,8,
  C.ink
 );

 rect(
  9,9,
  102*
  (
   player.hp/
   player.max
  ),
  6,
  C.red
 );

 rect(
  8,33,
  104,5,
  C.ink
 );

 rect(
  8,33,
  104*
  (
   xp/
   need
  ),
  5,
  C.green
 );

 bsLegacyTextPush();

 try{

  text(
   `HP ${Math.ceil(player.hp)}/${player.max}`,
   10,
   24,
   7
  );

  text(
   `LV ${level}   TIME ${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`,
   W-8,
   12,
   8,
   C.white,
   'right'
  );

  text(
   `BUGS ${kills}   ELITE ${Math.max(0,Math.ceil(nextBoss-time))}s`,
   W-8,
   24,
   7,
   C.muted,
   'right'
  );

  text(
   `COINS ${saved.coins}`,
   W-8,
   36,
   7,
   C.yellow,
   'right'
  );

  if(player.magnetBoost>0){

   text(
    `MAGNET MAYHEM ${Math.ceil(player.magnetBoost)}s`,
    W-8,
    48,
    7,
    C.cyan,
    'right'
   )
  }

 }finally{

  bsLegacyTextPop()
 }


 if(banner>0){

  text(
   enemies.some(
    e=>e.type==='ceo'
   )
    ?'WARNING: CEO OVERLORD!'
    :enemies.some(
      e=>e.type==='poopSage'
     )
      ?'WARNING: POOP SAGE'
      :enemies.some(
        e=>e.boss
       )
        ?'WARNING: OVERLORD ONLINE!'
        :'SECTOR CLEARED!',

   W/2,
   48,
   11,
   C.yellow,
   'center'
  )
 }


 bsDrawBossCallout283();
 bsDrawBossLockFlash()
}

function drawGame(){let _bsPrevTextSuppressed=bsSuppressText;if(scene!=='play')bsSuppressText=true;drawBackground();let ox=shake?rand(-shake,shake):0,oy=shake?rand(-shake,shake):0;x.save();x.translate(ox-camX,oy-camY);bsRefreshVisibleEnemies();bsDrawSageClouds();
 // Aura damage pulses remain independent; render one bounded visual envelope.
 let auraVisual=null;for(const r of rings)if(r.ringKind==='phase'&&r.life>0&&(!auraVisual||r.radius>auraVisual.radius))auraVisual=r;
 for(const ring of rings){
 if(ring.ringKind==='phase'&&ring!==auraVisual)continue;
 if(!bsWorldCircleVisible(ring.x,ring.y,ring.radius,24))continue;
 if(bsDrawLibraryRing228(ring))continue;
 let p=1-ring.life/ring.maxLife,fade=Math.sin(Math.min(1,p)*Math.PI);if(ring.ringKind!=='vine'&&weapons[ring.key]?.evolved)bsReviewDrawGlow212(ring.x,ring.y,Math.max(12,ring.drawRadius||ring.radius),BS_REVIEW_COLORS212[ring.key],fade*.36);
 x.save();
 if(ring.ringKind==='pulse'){
  x.globalAlpha=fade*.65;x.strokeStyle=ring.col;x.lineWidth=1;
  x.beginPath();x.arc(ring.x,ring.y,Math.max(1,ring.radius*(.3+.7*p)),0,Math.PI*2);x.stroke();
 }else if(ring.ringKind==='phase'){
  const pulse=.5-.5*Math.cos(time*Math.PI*2/ring.maxLife);x.globalCompositeOperation='source-over';x.shadowBlur=0;
  for(const q of [pulse,1-pulse]){const radius=ring.radius*(.08+.92*q);for(let i=0;i<2;i++){x.globalAlpha=.5+i*.2;x.strokeStyle=weapons.aura.evolved?(i?'#ff3154':'#9d092c'):(i?'#ffd1f6':'#ff72e3');x.lineWidth=(1+i)*.25;x.beginPath();x.arc(ring.x,ring.y,radius+i*1.6,0,Math.PI*2);x.stroke()}}
 }else if(ring.ringKind==='voidphase'){
  let r=ring.drawRadius||ring.radius*p;x.globalCompositeOperation='lighter';x.shadowColor='#8f45ff';x.shadowBlur=9;
  for(let i=0;i<4;i++){x.globalAlpha=(.12+i*.10)*fade;x.strokeStyle=weapons.void.evolved?(i&1?'#4b087d':'#13021f'):(i&1?'#c45cff':'#7138ff');x.lineWidth=1+(i%2);x.beginPath();x.arc(ring.x,ring.y,Math.max(2,r-i*2.2),0,Math.PI*2);x.stroke()}
  for(let i=0;i<14;i++){let a=i*2.399+ring.seed,r2=r*(.35+.55*((i%3)/2));x.globalAlpha=.14*fade;let px=ring.x+Math.cos(a)*r2,py=ring.y+Math.sin(a)*r2;x.fillStyle='#8d3cff';x.beginPath();x.arc(px,py,1+(i&1)*.5,0,Math.PI*2);x.fill()}
 }else if(ring.ringKind==='firepool'){
   bsRequire(typeof bsStatus126FirePool==='function','Elemental Flame Ring renderer is unavailable','render');bsStatus126FirePool(ring,p,fade)
 }else if(ring.ringKind==='vine'){
  let len=ring.drawLength||0,steps=12;x.globalCompositeOperation='source-over';x.globalAlpha=.8*fade;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#3ecf63';x.lineWidth=1.5;x.shadowColor=weapons.rose.evolved?'#cbff47':'#52ef77';x.shadowBlur=2;x.beginPath();
  for(let i=0;i<=steps;i++){let t=i/steps,d=len*t,a=ring.angle+Math.sin(t*8+ring.seed+time*.7)*.22,px=ring.x+Math.cos(a)*d,py=ring.y+Math.sin(a)*d;if(i?x.lineTo(px,py):x.moveTo(px,py)){} }x.stroke();
  x.shadowBlur=0;for(let i=1;i<=steps;i++){let t=i/steps,d=len*t,a=ring.angle+Math.sin(t*8+ring.seed+time*.7)*.22,px=ring.x+Math.cos(a)*d,py=ring.y+Math.sin(a)*d,n=a+Math.PI/2,side=i&2?1:-1;x.strokeStyle=weapons.rose.evolved?'#ff3150':'#b8ff9a';x.lineWidth=.5;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(n)*side*4,py+Math.sin(n)*side*4);x.stroke()}
 }else if(ring.ringKind==='spore'){
  let r=ring.drawRadius||4;if(p<.34){x.globalAlpha=.8;x.fillStyle='#c7dc4e';x.shadowColor='#dff76a';x.shadowBlur=5;x.beginPath();bsReviewCircle212(ring.x,ring.y,r);x.fill();x.globalAlpha=.45;x.strokeStyle='#efff8a';x.beginPath();bsReviewCircle212(ring.x,ring.y,r+2);x.stroke()}else{x.globalAlpha=.16*fade;x.fillStyle='#a7bb3d';x.beginPath();bsReviewCircle212(ring.x,ring.y,r);x.fill();x.globalAlpha=.35*fade;x.strokeStyle='#d7e75a';x.lineWidth=2;x.beginPath();bsReviewCircle212(ring.x,ring.y,r);x.stroke();for(let i=0;i<10;i++){let a=i*2.31+ring.seed,d=r*(.18+.72*((i*37%10)/10));x.globalAlpha=.25+.2*fade;pixel(ring.x+Math.cos(a+time*.15)*d,ring.y+Math.sin(a)*d,1,i&1?'#dfea63':'#819c36')}}
 }else{
  bsRequire(false,`Unknown ring renderer kind: ${ring.ringKind}`,'render')
 }
 x.restore()
}
 drawWorldShadows();
 for(const g of gems)if(g.x>=camX-10&&g.x<=camX+W+10&&g.y>=camY-10&&g.y<=camY+H+10)drawGem(g);for(const l of loot){if(!bsWorldPointVisible(l.x,l.y,48))continue;if(l.type==='crate'){bsRequire(art.chestReady,'Chest atlas is unavailable','render');bsDrawPickup217(art.chest,0,0,art.chest.width,art.chest.height,l.x-18,l.y-18,36,36,'#ffec9d');bsPickupGlint217(l.x,l.y,36)}else if(l.type==='food'){bsDrawModernApple(l.x,l.y)}else if(l.type==='magnet'||l.type==='firewall'){/* dedicated drop-art pass owns these sprites */}else if(l.type==='coin'){x.fillStyle=C.ink;x.beginPath();x.arc(l.x,l.y,5,0,Math.PI*2);x.fill();x.fillStyle=C.yellow;x.beginPath();x.arc(l.x,l.y,4,0,Math.PI*2);x.fill();rect(l.x-1,l.y-3,2,6,C.orange);rect(l.x-2,l.y-1,4,2,C.white)}else bsRequire(false,`Unknown loot render type: ${l.type}`,'render')}for(let pi=0,ps=bsPerfParticleStep();pi<particles.length;pi+=ps){let p=particles[pi];if(bsWorldPointVisible(p.x,p.y,6)){x.save();x.globalAlpha*=Math.min(1,p.t/(p.maxLife212||.32));if(p.bsIceShard212){x.translate(p.x,p.y);x.rotate(p.angle212+(p.maxLife212-p.t)*6);x.drawImage(bsReviewSprite212('ice',p.evolved212,0),-2,-1,4,2)}else rect(p.x-.75,p.y-.75,1.5,1.5,p.col);x.restore()}}bsDrawEnemyProjectiles();for(const e of bsRenderVisibleEnemies){if(e.slow>0)drawElementStatus(e,'ice');if(e.burn>0)drawElementStatus(e,'fire');if(e.poison>0)drawElementStatus(e,'poison');if(e.stun>0){text('ZAP',e.x,e.y-e.r-13,5,C.yellow,'center')}if(e.confused>0){text('???',e.x,e.y-e.r-13,5,C.pink,'center')}if(e.outline){let b=enemyVisualBounds(e),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2,rx=Math.max(e.r+5,b.width*.42),ry=Math.max(e.r+4,b.height*.32);x.save();x.strokeStyle=C.yellow;x.shadowColor=C.orange;x.shadowBlur=7;x.lineWidth=2;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);x.stroke();x.restore()}}
 const bsRenderNow=performance.now();
 for(const e of bsRenderVisibleEnemies){x.save();if(e.hit>0)x.translate(Math.sin((bsRenderNow+e.x)*.22)*2.2,Math.cos((bsRenderNow+e.y)*.19)*1.2);if(e.type==='storeElite'||e.type==='knifeElite'||e.type==='bikeElite'||e.type==='scooterElite')drawMinuteElite(e,Math.sin(time*7+(e.wiggle||0))*.045);else drawArtBug(e);x.restore()}
 drawEnemyHealthBars();
 for(const s of enemyShots)if(s.type==='storeShot'&&bsWorldPointVisible(s.x,s.y,24))bsDrawStoreShot212(s);
 for(const b of bullets)if(bsWorldPointVisible(b.x,b.y,Math.max(40,b.bsBeamLength212||0)))drawShot(b)
 if(!player.inv||Math.floor(time*15)%2)drawArtHero()
 bsDrawFloatingTexts283();x.restore();

  bsDrawForegroundProps224(ox,oy);

  // Candelabras are world objects.
  // Final fog is applied later by module 95.
  bsDrawObjects();


  {
   const now=performance.now();

   if(
    now-
    (drawGame._worldDiag265||0)
    >=1000
   ){
    drawGame._worldDiag265=now;

    bsRuntime.diagnostics?.sample?.(
     'render:world-presentation-call',
     {
      foreground:
       typeof bsDrawForegroundProps224==='function',
      fog:
       typeof bsDrawExplorationFog231==='function',
      caveMarker:
       typeof bsCaveMarker231==='function',
      candelabras:
       typeof bsDrawObjects==='function',
      scene,
      stage
     }
    )
   }
  }

 drawFlameWipe();drawIndicators();rect(8,8,104,8,C.ink);rect(9,9,102*(player.hp/player.max),6,C.red);rect(8,33,104,5,C.ink);rect(8,33,104*(xp/need),5,C.green);
 bsLegacyTextPush();try{text(`HP ${Math.ceil(player.hp)}/${player.max}`,10,24,7);text(`LV ${level}   TIME ${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`,W-8,12,8,C.white,'right');text(`BUGS ${kills}   ELITE ${Math.max(0,Math.ceil(nextBoss-time))}s`,W-8,24,7,C.muted,'right');text(`COINS ${saved.coins}`,W-8,36,7,C.yellow,'right');if(player.magnetBoost>0)text(`MAGNET MAYHEM ${Math.ceil(player.magnetBoost)}s`,W-8,48,7,C.cyan,'right')}finally{bsLegacyTextPop()}
 if(banner>0){text(enemies.some(e=>e.type==='ceo')?'WARNING: CEO OVERLORD!':enemies.some(e=>e.type==='poopSage')?'WARNING: POOP SAGE':enemies.some(e=>e.boss)?'WARNING: OVERLORD ONLINE!':'SECTOR CLEARED!',W/2,48,11,C.yellow,'center')}bsDrawBossLockFlash();bsSuppressText=_bsPrevTextSuppressed
}

// ============================================================================
// MERGED FROM: src/modules/09-ui-base-input.js
// ============================================================================
// Byte Swarm modular extraction: original lines 736-790.
// base title/level/meta/dead/pause screens, event listeners and input router.

function drawTitle(){const mi=hasCheckpoint?2:1,controller=activeInput==='controller',stageName=stage===0?'CEO OVERLORD':stage===1?'POOP SAGE':bossDefs[stage-2][0];rect(0,0,W,H,C.night);for(let i=0;i<W;i+=16)for(let j=0;j<H;j+=16)rect(i,j,1,1,C.grid);text('BYTE',W/2,50,30,C.cyan,'center');text('SWARM',W/2,78,30,C.pink,'center');text(`STAGE ${stage+1}/${saved.stageUnlock}: ${stageName}`,W/2,101,9,C.yellow,'center');text('LEFT / RIGHT: SELECT STAGE · SURVIVE 15 MINUTES',W/2,114,7,C.muted,'center');panel(126,84);text(`${selected===0?'> ':''}START NEW RUN`,W/2,145,12,selected===0?C.yellow:C.white,'center');if(hasCheckpoint)text(`${selected===1?'> ':''}RESUME CHECKPOINT`,W/2,166,11,selected===1?C.green:C.white,'center');text(`${selected===mi?'> ':''}META POWERUPS`,W/2,187,11,selected===mi?C.cyan:C.white,'center');text(controller?'D-PAD / EITHER STICK: MOVE · A / LB: SELECT':'WASD / ARROWS: MOVE · ENTER: SELECT',W/2,219,9,C.white,'center');text(controller?'B / LT: BACK · START: PAUSE · SELECT: MAP · Y: FULLSCREEN':'P: PAUSE · F: FULLSCREEN',W/2,232,9,C.cyan,'center');text(`COINS: ${saved.coins}    BOSS CORES: ${saved.bosses}`,W/2,246,8,C.green,'center');}
function drawLevel(){drawGame();rect(0,0,W,H,'rgba(5,7,18,.72)');panel(42,202);text('LEVEL UP!',W/2,64,18,C.yellow,'center');text('CHOOSE ONE BYTE',W/2,80,8,C.muted,'center');choices.forEach((u,i)=>{let yy=96+i*39,active=i===selected,icon=u[0]==='item'?u[1]:u[0]==='evolve'?evo[u[1]][0]:null;rect(65,yy,350,31,active?C.grid:C.night);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(65,yy,350,31);if(icon)drawItemIcon(icon,82,yy+15);text(`${active?'▶ ':''}${u[2]}`,icon?94:78,yy+11,10,active?C.yellow:C.white);text(u[3]||'',icon?94:78,yy+23,7,C.muted)});let ry=211,active=selected===choices.length,can=rerollsLeft>0;rect(145,ry,190,24,active&&can?C.grid:C.night);x.strokeStyle=can?(active?C.yellow:C.cyan):C.muted;x.strokeRect(145,ry,190,24);text(`${active?'▶ ':''}REROLL  ×${rerollsLeft}`,W/2,ry+12,9,can?(active?C.yellow:C.cyan):C.muted,'center');}
function drawChest(){drawGame();rect(0,0,W,H,'rgba(5,7,18,.72)');panel(35,212);text('BOSS CACHE',W/2,55,18,C.yellow,'center');text(`${chestLeft} CORE${chestLeft===1?'':'S'} REMAIN · OWNED GEAR ONLY`,W/2,73,8,C.muted,'center');choices.forEach((u,i)=>{let yy=88+i*39,active=i===selected,magnet=u[0]==='tempMagnet',icon=u[0]==='item'?u[1]:u[0]==='evolve'?evo[u[1]][0]:null;rect(65,yy,350,31,active?C.grid:C.night);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(65,yy,350,31);if(magnet){rect(76,yy+8,4,10,C.cyan);rect(88,yy+8,4,10,C.cyan);rect(78,yy+16,12,4,C.cyan);rect(80,yy+18,8,3,C.ink)}if(icon)drawItemIcon(icon,82,yy+15);text(`${active?'▶ ':''}${u[2]}`,magnet||icon?100:78,yy+11,10,active?C.yellow:C.white);text(u[3],magnet||icon?100:78,yy+23,7,C.muted)});let ry=205,active=selected===choices.length,can=rerollsLeft>0;rect(145,ry,190,24,active&&can?C.grid:C.night);x.strokeStyle=can?(active?C.yellow:C.cyan):C.muted;x.strokeRect(145,ry,190,24);text(`${active?'▶ ':''}REROLL  ×${rerollsLeft}`,W/2,ry+12,9,can?(active?C.yellow:C.cyan):C.muted,'center');}
function drawMeta(){rect(0,0,W,H,C.night);panel(18,234);text('META POWERUPS',W/2,34,15,C.cyan,'center');text(`COINS: ${saved.coins}  |  ALL POWER TREES CAP AT LV 20`,W/2,50,7,C.green,'center');const entries=metaEntries(),visible=6,rowH=29,top=60;ensureMetaVisible();for(let slot=0;slot<visible;slot++){const i=metaScroll+slot;if(i>=entries.length)break;const e=entries[i],yy=top+slot*rowH,active=i===selected;rect(65,yy,350,25,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(65,yy,350,25);if(e.type==='upgrade'){const u=e.data,cost=metaCost(u[1]),lv=saved[u[1]],cap=u[1]==='rerolls'?5:20,can=saved.coins>=cost&&lv<cap;text(`${active?'> ':''}${u[0]}  LV ${lv}/${cap}`,76,yy+9,8,active?C.yellow:C.white);text(lv>=cap?'MAXED':`COST ${cost}`,76,yy+18,7,can?C.green:C.red)}else{const [label,key]=e.data;let shown=label;if(key==='resetSave'&&performance.now()<resetSaveArmedUntil)shown='PRESS AGAIN TO RESET';text(`${active?'> ':''}${shown}`,76,yy+13,8,key==='resetSave'?C.orange:C.cyan)}}if(metaScroll>0)text('▲',W/2,56,8,C.white,'center');if(metaScroll+visible<entries.length)text('▼',W/2,240,8,C.white,'center');text('UP / DOWN OR WHEEL: SCROLL   ENTER / TAP: SELECT   P: BACK',W/2,264,6,C.muted,'center')}
let drawDead=null;
function dots(n,max){return '●'.repeat(n)+'○'.repeat(max-n)}
function drawPause(){let controller=activeInput==='controller',sv=Math.round((saved.soundVolume??10)*10),mv=Math.round((saved.musicVolume??10)*10);drawGame();rect(0,0,W,H,'rgba(5,5,14,.78)');panel(27,216);text('PAUSED',W/2,43,16,C.cyan,'center');text('WEAPONS',54,59,8,C.yellow);let ws=Object.values(weapons).filter(w=>w.level);ws.slice(0,6).forEach((w,i)=>{let yy=73+i*15,evolved=w.evolved&&evo[w.key];if(evolved)drawEvolutionIcon(w.key,53,yy,13);else drawWeaponIcon(w.key,53,yy,13);text(evolved?evo[w.key][1]:w.name,63,yy,6,C.white);text(evolved?'●':dots(w.level,8),178,yy,6,evolved?C.yellow:w.col)});text('ITEMS',292,59,8,C.green);let its=Object.values(items).filter(i=>i.level);its.slice(0,6).forEach((it,i)=>{let yy=73+i*15;drawItemIcon(it.key,290,yy,13);text(it.name,300,yy,6,C.white);text(dots(it.level,5),398,yy,6,it.col)});text('UP / DOWN: AUDIO   LEFT / RIGHT: ADJUST',W/2,161,6,C.muted,'center');text(`${pauseAudioFocus===0?'> ':''}SOUND VOL  < ${saved.sound===false?'MUTED':sv+'%'} >`,W/2,175,8,pauseAudioFocus===0?C.yellow:C.white,'center');text(`${pauseAudioFocus===1?'> ':''}MUSIC VOL  < ${saved.music===false?'MUTED':mv+'%'} >`,W/2,189,8,pauseAudioFocus===1?C.yellow:C.white,'center');text(controller?'B / LT / START / SELECT: RESUME':'P: RESUME',W/2,205,8,C.white,'center');text(controller?`X: MUSIC MUTE · Y: FULLSCREEN`:`S: SOUND MUTE   N: MUSIC MUTE   F: FULLSCREEN`,W/2,220,7,C.cyan,'center');text(controller?'RT: EXIT TO MENU':'M: EXIT TO MENU',W/2,235,8,C.yellow,'center')}
let drawVictory=null;
function draw(){if(scene==='title')drawTitle();else if(scene==='play')drawGame();else if(scene==='level')drawLevel();else if(scene==='chest')drawChest();else if(scene==='meta')drawMeta();else if(scene==='dead')drawDead();else if(scene==='victory')drawVictory();else drawPause()}
bsRequire(window.PointerEvent,'Pointer Events API unavailable','input');

// Pointer Events own mobile gestures, including non-primary fingers and cancellation.
// Legacy Touch Events are observed by diagnostics only; never deliver them twice.

// ============================================================================
// MERGED FROM: src/modules/10-render-ui-patches.js
// ============================================================================
// Byte Swarm modular extraction: original lines 791-904.
// atlas/evolution rendering patches and initial runtime initialization.

drawItemIcon=(key,px,py,size=14)=>{let id=itemSprites[key];bsRequire(items[key],`Unknown item icon key: ${key}`,'render');bsRequire(id!==undefined,`Missing item sprite mapping: ${key}`,'render');bsRequire(itemArtReady,'Item atlas is unavailable','render');let cw=itemArt.width/5,ch=itemArt.height/3;x.drawImage(itemArt,id%5*cw,Math.floor(id/5)*ch,cw,ch,px-size/2,py-size/2,size,size)};const evoIconCache=new Map();
function evolutionIconCanvas(key){
 if(evoIconCache.has(key))return evoIconCache.get(key);
 let sp=evolutionSprites[key];bsRequire(sp,`Missing evolution sprite mapping: ${key}`,'render');
 let img=evolutionArt[sp[0]],id=sp[1];
 bsRequire(evolutionArtReady,`Evolution atlas unavailable for ${key}`,'render');bsRequire(img&&img.complete&&img.naturalWidth>0,`Evolution atlas unavailable for ${key}`,'render');

 const cols=5,rows=3,iw=img.naturalWidth,ih=img.naturalHeight;
 bsRequire(id>=0&&id<15,`Invalid evolution atlas cell ${id} for ${key}`,'render');
 const ratio=iw/ih,targetRatio=cols/rows;
 bsRequire(iw>=cols&&ih>=rows&&Math.abs(ratio-targetRatio)<0.08,`Evolution atlas geometry mismatch for ${key}: ${iw}x${ih}`,'render');
 const col=id%cols,row=Math.floor(id/cols),
       sx=Math.floor(col*iw/cols),sy=Math.floor(row*ih/rows),
       ex=Math.floor((col+1)*iw/cols),ey=Math.floor((row+1)*ih/rows),
       cw=ex-sx,ch=ey-sy;
 bsRequire(cw>0&&ch>0,`Evolution atlas cell geometry invalid for ${key}: ${iw}x${ih}`,'render');
 let cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
 let g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
 g.drawImage(img,sx,sy,cw,ch,0,0,cw,ch);

 try{
  let im=g.getImageData(0,0,cw,ch),d=im.data,
      seen=new Uint8Array(cw*ch),queue=new Int32Array(cw*ch),qh=0,qt=0;

  const sample=(x0,y0)=>{let k=(y0*cw+x0)*4;return[d[k],d[k+1],d[k+2],d[k+3]]};
  const corners=[sample(0,0),sample(cw-1,0),sample(0,ch-1),sample(cw-1,ch-1)];
  let bg=[
   (corners[0][0]+corners[1][0]+corners[2][0]+corners[3][0])/4,
   (corners[0][1]+corners[1][1]+corners[2][1]+corners[3][1])/4,
   (corners[0][2]+corners[1][2]+corners[2][2]+corners[3][2])/4
  ];

  const bgLike=(p)=>{
   let k=p*4;
   if(d[k+3]===0)return true;
   let diff=Math.abs(d[k]-bg[0])+Math.abs(d[k+1]-bg[1])+Math.abs(d[k+2]-bg[2]);
   return diff<54;
  };
  const push=(x0,y0)=>{
   if(x0<0||y0<0||x0>=cw||y0>=ch)return;
   let p=y0*cw+x0;
   if(seen[p]||!bgLike(p))return;
   seen[p]=1;queue[qt++]=p;
  };

  for(let xx=0;xx<cw;xx++){push(xx,0);push(xx,ch-1)}
  for(let yy=1;yy<ch-1;yy++){push(0,yy);push(cw-1,yy)}

  while(qh<qt){
   let p=queue[qh++],xx=p%cw,yy=(p/cw)|0;
   d[p*4+3]=0;
   push(xx-1,yy);push(xx+1,yy);push(xx,yy-1);push(xx,yy+1);
  }

  g.putImageData(im,0,0)
 }catch(err){bsRuntime.fatal(`render:evolution-icon:${key}`,err)}
 evoIconCache.set(key,cv);return cv
}
function drawEvolutionIcon(key,px,py,size=18){
 bsRequire(evolutionArtReady,'Evolution atlases are unavailable','render');const cv=evolutionIconCanvas(key);bsRequire(cv,`Evolution icon unavailable: ${key}`,'render');x.drawImage(cv,px-size/2,py-size/2,size,size)
}
drawChest=()=>{drawGame();rect(0,0,W,H,'rgba(5,7,18,.72)');panel(35,220);text('ELITE STASH',W/2,55,18,C.yellow,'center');text(`${chestLeft} CORE${chestLeft===1?'':'S'} REMAIN`,W/2,73,7,C.muted,'center');choices.forEach((u,i)=>{let yy=88+i*39,active=i===selected,magnet=u[0]==='tempMagnet',icon=u[0]==='item'||u[0]==='weapon'?u[1]:null;rect(65,yy,350,31,active?C.grid:C.night);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(65,yy,350,31);if(magnet){rect(76,yy+8,4,10,C.cyan);rect(88,yy+8,4,10,C.cyan);rect(78,yy+16,12,4,C.cyan)}if(u[0]==='item')drawItemIcon(u[1],82,yy+15);else if(u[0]==='weapon')drawWeaponIcon(u[1],82,yy+15);else if(u[0]==='evolve')drawEvolutionIcon(u[1],82,yy+15);text(`${active?'> ':''}${u[2]}`,magnet||icon||u[0]==='evolve'?100:78,yy+11,10,active?C.yellow:C.white);text(u[3],magnet||icon||u[0]==='evolve'?100:78,yy+23,7,C.muted)});let yy=205,active=selected===choices.length,can=rerollsLeft>0;rect(65,yy,350,31,active&&can?C.grid:C.night);x.strokeStyle=can?(active?C.yellow:C.cyan):C.muted;x.strokeRect(65,yy,350,31);text(`${active?'> ':''}REROLL  ×${rerollsLeft}`,W/2,yy+15,10,can?(active?C.yellow:C.cyan):C.muted,'center')};let last=performance.now();function loop(now){if(bsRuntime.halted)return;requestAnimationFrame(loop);bsBeginInputFrame186();try{
 const frameMs=Math.min(80,Math.max(0,now-last)),dt=Math.min(.04,frameMs/1000);last=now;
 bsRuntime.guard('frame:perf',()=>bsPerfFrame(frameMs));
 bsRuntime.guard('frame:gamepad',()=>pollPad());bsRuntime.guard('frame:input',()=>input());
 bsRuntime.guard('frame:music',()=>chipMusic(dt));bsRuntime.guard('frame:update',()=>update(dt));
 bsRuntime.guard('frame:text-begin',()=>bsBeginTextFrame());bsRuntime.guard('frame:draw',()=>bsDrawNativeFrame());
 }finally{bsEndInputFrame186()}}
bsRuntime.guard('init:save-load',()=>load());selected=hasCheckpoint?1:0;titleSaveOpen=false;showCursor();
function drawWeaponIcon(key,px,py,size=16){let s=weaponSprites[key];bsRequire(weapons[key],`Unknown weapon icon key: ${key}`,'render');bsRequire(s,`Missing weapon sprite mapping: ${key}`,'render');bsRequire(weaponArtReady,'Weapon atlases are unavailable','render');let img=weaponArt[s[0]],id=s[1];bsRequire(img&&img.complete&&img.naturalWidth>0,`Weapon atlas unavailable for ${key}`,'render');x.drawImage(img,id%3*512,Math.floor(id/3)*512,512,512,px-size/2,py-size/2,size,size)}drawLevel=()=>{drawGame();rect(0,0,W,H,'rgba(5,7,18,.72)');panel(42,214);text('LEVEL UP!',W/2,64,18,C.yellow,'center');text('CHOOSE ONE BYTE',W/2,80,8,C.muted,'center');choices.forEach((u,i)=>{let yy=96+i*39,active=i===selected,icon=u[0]==='item'?u[1]:(u[0]==='weapon'||u[0]==='evolve')?u[1]:null;rect(65,yy,350,31,active?C.grid:C.night);x.strokeStyle=active?C.yellow:C.muted;x.strokeRect(65,yy,350,31);if(u[0]==='item')drawItemIcon(icon,82,yy+15);else if(u[0]==='weapon'||u[0]==='evolve')drawWeaponIcon(u[1],82,yy+15);text(`${active?'> ':''}${u[2]}`,icon?94:78,yy+11,10,active?C.yellow:C.white);text(u[3]||'',icon?94:78,yy+23,7,C.muted);let partner=discoveredPartnerText(u[0],u[1]);if(partner){text('EVO WITH',405,yy+9,6,C.pink,'right');text(partner,405,yy+21,6,C.cyan,'right')}});let yy=213,active=selected===choices.length,can=rerollsLeft>0;rect(65,yy,350,31,active&&can?C.grid:C.night);x.strokeStyle=can?(active?C.yellow:C.cyan):C.muted;x.strokeRect(65,yy,350,31);text(`${active?'> ':''}REROLL  ×${rerollsLeft}`,W/2,yy+15,10,can?(active?C.yellow:C.cyan):C.muted,'center')};
const baseEnemySpawn=enemy,baseMinuteElite=minuteElite;enemy=(minute=false)=>{const before=enemies.length;baseEnemySpawn(false);if(enemies.length===before)return;let e=enemies[enemies.length-1];e.elite=minute;e.outline=minute;e.minuteElite=minute;e.rank=minute?'MINUTE ELITE':'BRUTE'};minuteElite=()=>{baseMinuteElite();let e=enemies[enemies.length-1];if(e)e.minuteElite=true};drawIndicators=()=>{
 const edgePoint=(wx,wy,padX,padY)=>{let dx=wx-player.x,dy=wy-player.y,q=Math.max(Math.abs(dx)/(W/2-padX),Math.abs(dy)/(H/2-padY),1);return{x:W/2+dx/q,y:H/2+dy/q}};
 for(const l of loot)if(l.eliteStash&&(l.x<camX||l.x>camX+W||l.y<camY||l.y>camY+H)){
  let p=edgePoint(l.x,l.y,18,36);
  bsRequire(art.chestReady,'Chest atlas is unavailable','render');x.drawImage(art.chest,0,0,art.chest.width,art.chest.height,p.x-10,p.y-10,20,20)
 }
 for(const e of enemies)if((e.minuteElite||e.boss)&&(e.x<camX||e.x>camX+W||e.y<camY||e.y>camY+H)){
  let p=edgePoint(e.x,e.y,18,36);
  bsRequire(dangerIndicatorArtReady,'Elite/boss danger indicator art is unavailable','render');x.drawImage(dangerIndicatorArt,p.x-10,p.y-10,20,20)
 }
};
const baseDrawTitle=drawTitle;drawTitle=()=>{baseDrawTitle();text(`RUN RECORD: ${saved.maxKills||0} KILLS`,W/2,262,7,C.green,'center');if(stage+1>=saved.stageUnlock)text(`STAGE RECORD: ${String(Math.floor((saved.best||0)/60)).padStart(2,'0')}:${String(Math.floor((saved.best||0)%60)).padStart(2,'0')}`,W/2,252,7,C.muted,'center');
 // Small save icon in the title screen's top-right corner.
 const ix=447,iy=17,active=selected===(hasCheckpoint?3:2);
 rect(ix-9,iy-8,18,16,active?C.grid:C.ink);x.strokeStyle=active?C.yellow:C.cyan;x.strokeRect(ix-9,iy-8,18,16);
 rect(ix-5,iy-5,10,5,C.cyan);rect(ix-4,iy+2,8,4,C.white);rect(ix+3,iy-5,2,3,C.ink);
 if(titleSaveOpen){
  rect(322,31,146,82,C.ink);x.strokeStyle=C.cyan;x.strokeRect(322,31,146,82);text('SAVE DATA',395,42,8,C.cyan,'center');
  titleSaveActions.forEach((a,i)=>{let yy=56+i*18,sel=i===titleSaveSelected;rect(329,yy-7,132,15,sel?C.grid:C.night);x.strokeStyle=sel?C.yellow:C.muted;x.strokeRect(329,yy-7,132,15);text(`${sel?'> ':''}${a[0]}`,337,yy,7,a[1]==='resetSave'?C.orange:C.white)});
 }
};
const specialEnemyArtDraw=drawArtBug;drawArtBug=e=>{
 if(!e.boss&&!e.type.includes('Elite')){
  const img=stageEnemyArt[stage],id=e.artId||0;bsRequire(bsStageEnemyReady(stage)&&img,`Stage enemy atlas unavailable for stage ${stage+1}`,'render');
  let src=stageEnemySourceRect(img,stage,id),size=e.type==='tank'?40:e.type==='skitter'?32:35,squish=Math.sin(time*(e.type==='skitter'?14:7)+(e.wiggle||0))*.045,tf=stageFacingTransform(e,stage,id,squish);
  x.save();x.translate(e.x,e.y);if(tf.rot)x.rotate(tf.rot);if(tf.skew)x.transform(1,0,tf.skew,1,0,0);x.scale(tf.sx,tf.sy);x.drawImage(img,src.sx,src.sy,src.sw,src.sh,-size/2,-size/2,size,size);x.restore();return
 }
 specialEnemyArtDraw(e)
};
