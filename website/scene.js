(()=>{const cv=document.getElementById('scene');if(!cv)return;const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;const gl=cv.getContext('webgl',{antialias:true});if(!gl)return;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},P=gl.createProgram();
gl.attachShader(P,sh(gl.VERTEX_SHADER,`attribute vec3 p,n,c;uniform mat4 V,M;uniform float ps;varying vec3 N,C,W;void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M)*n;C=c;gl_Position=V*w;gl_PointSize=ps/gl_Position.w;}`));
gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 N,C,W;uniform vec3 eye,tint;uniform float al,glow,pt;
void main(){float a=al;vec3 col=C*tint;if(pt>0.){float d=length(gl_PointCoord-.5);if(d>.5)discard;a*=1.-d*2.;}else{vec3 n=normalize(N),v=normalize(eye-W),l=normalize(vec3(.5,.8,.35));if(dot(n,v)<0.)n=-n;
float df=max(dot(n,l),0.),sp=pow(max(dot(n,normalize(l+v)),0.),40.),rim=pow(1.-max(dot(n,v),0.),3.),back=max(dot(-n,l),0.);
col*=mix(vec3(.16,.2,.3),vec3(.6,.5,.4),n.y*.5+.5)+df*vec3(1.25,1.08,.85)+back*vec3(.35,.5,.05)+glow;col+=sp*.35+rim*vec3(.15,.55,.6)*.6;col*=.55+.45*smoothstep(0.,4.,W.y+2.5);}
float f=1.-exp(-pow(length(eye-W)*.028,2.));col=mix(col/(col*.25+.85),vec3(.024,.078,.06),f);gl_FragColor=vec4(col,a);}`));
gl.linkProgram(P);gl.useProgram(P);const U={};['V','M','ps','eye','tint','al','glow','pt'].forEach(k=>U[k]=gl.getUniformLocation(P,k));
const A=['p','n','c'].map(k=>gl.getAttribLocation(P,k));A.forEach(a=>gl.enableVertexAttribArray(a));
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=x=>Math.max(0,Math.min(1,x));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// parametric surface -> buffer
function mesh(nu,nv,f){const d=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,[p,c]=f(u,v),e=.002,u2=u<.5?u+e:u-e,v2=v<.5?v+e:v-e;
let n=norm(cross(sub(f(u2,v)[0],p),sub(f(u,v2)[0],p)));if((u<.5)!=(v<.5))n=mul(n,-1);d.push(...p,...n,...c)}
for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1)}
const vb=gl.createBuffer(),eb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);return{vb,eb,n:ix.length,per:nv*6}}
function bind(vb){gl.bindBuffer(gl.ARRAY_BUFFER,vb);A.forEach((a,i)=>gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12))}
function model(t=[0,0,0],r=[0,0,0],s=1){const[x,y,z]=r,a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
return[(c*e+d*b*f)*s,a*f*s,(-d*e+c*b*f)*s,0,(-c*f+d*b*e)*s,a*e*s,(d*f+c*b*e)*s,0,d*a*s,-b*s,c*a*s,0,...t,1]}
function draw(m,M,{al=1,glow=0,tint=[1,1,1],n=m.n}={}){bind(m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);gl.uniformMatrix4fv(U.M,false,M);gl.uniform1f(U.al,al);gl.uniform1f(U.glow,glow);gl.uniform3fv(U.tint,tint);gl.uniform1f(U.pt,0);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0)}
const G=[.24,.52,.12],TAU=Math.PI*2;
const leaf=mesh(14,8,(u,v)=>{const s=v*2-1,w=Math.sin(Math.PI*Math.pow(u,.8))*.42,x=s*w,vein=Math.abs(s)<.05||(Math.abs((u*6-Math.abs(s)*1.6)%1)<.12);
return[[x,Math.abs(x)*.45-u*u*.3+Math.sin(u*14)*s*s*.02,u*1.15],vein?[.72,.9,.34]:[.14+u*.26,.42+u*.28,.07]]});
const ball=mesh(20,24,(u,v)=>{const a=u*Math.PI,b=v*TAU;return[[Math.sin(a)*Math.cos(b),Math.cos(a)*.92,Math.sin(a)*Math.sin(b)],[.9,.13,.07]]});
const soil=mesh(14,90,(u,v)=>{const a=v*TAU,y=-u*2.8,c=u<.3?[.27,.15,.07]:u<.65?[.4,.23,.11]:[.55,.36,.18],k=rnd(.75,1.2),r=5-u*u*.9;return[[Math.cos(a)*r,y,Math.sin(a)*r],mul(c,k)]});
const disk=(r0,r1,y,col,j)=>mesh(30,90,(u,v)=>{const r=r0+(r1-r0)*u,a=v*TAU;return[[Math.cos(a)*r,y+Math.sin(r*7+a*9)*j,Math.sin(a)*r],col(u,v)]});
const top=disk(0,5,0,()=>mul([.25,.14,.07],rnd(.6,1.35)),.025),film=disk(.55,4.8,.1,()=>[.6,.82,1],.035);
const blade=mesh(4,2,(u,v)=>[[(v-.5)*.09*(1-u),u*.6,u*u*.2],[.12+u*.25,.35+u*.35,.08]]);
const grass=[...Array(520)].map(()=>{const a=rnd(0,TAU),r=rnd(1.3,4.9);return model([Math.cos(a)*r,0,Math.sin(a)*r],[0,rnd(0,TAU),0],rnd(.4,1.2))});
// trunk, branches, leaves
const bez=(a,b,c,t)=>add(add(mul(a,(1-t)**2),mul(b,2*t*(1-t))),mul(c,t*t)),limbs=[],leaves=[],ends=[];
function limb(a,b,c,rad,start,dur,n){limbs.push({start,dur,m:mesh(40,10,(u,v)=>{const p=bez(a,b,c,u),d=norm(sub(bez(a,b,c,u+.01),p)),s=norm(cross(d,[0,0,1])),q=cross(d,s),r=rad*(1-.8*u),an=v*TAU;return[add(p,add(mul(s,Math.cos(an)*r),mul(q,Math.sin(an)*r))),[.25,.38,.12]]})});
for(let i=0;i<n;i++){const u=rnd(.3,1);leaves.push({at:bez(a,b,c,u),start:start+dur*u,r:[rnd(-.5,.5),rnd(0,TAU),rnd(-.4,.4)],s:rnd(.45,1)})}}
const T0=[0,0,0],T1=[.6,3,.2],T2=[0,5.8,0];limb(T0,T1,T2,.26,0,.55,40);
for(let i=0;i<11;i++){const u=.25+i*.065,o=bez(T0,T1,T2,u),a=i*2.4,l=2.7-i*.13,e=add(o,[Math.cos(a)*l,rnd(.6,1.4),Math.sin(a)*l]);ends.push(e);limb(o,add(mul(add(o,e),.5),[0,.8,0]),e,.11,u*.55,.3,30)}
const fall=[...Array(60)].map(()=>[rnd(-6,6),rnd(0,9),rnd(-5,5),rnd(.4,1),rnd(0,7)]);
const bits=[...Array(280)].map(()=>[rnd(0,TAU),rnd(.6,5.05),rnd(.1,2.6),rnd(.5,1.2)]);
const dots=(n,col,f)=>{const d=new Float32Array(n*9);for(let i=0;i<n;i++)d.set([...f(),0,1,0,...col],i*9);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return{vb,n}};
const rain=dots(600,[.45,.8,1],()=>[rnd(-7,7),rnd(0,11),rnd(-7,7)]),pollen=dots(200,[.8,1,.4],()=>[rnd(-8,8),rnd(.3,9),rnd(-8,8)]);
function points(d,M,size){bind(d.vb);gl.uniformMatrix4fv(U.M,false,M);gl.uniform1f(U.pt,1);gl.uniform1f(U.ps,size);gl.uniform1f(U.al,.8);gl.uniform3fv(U.tint,[1,1,1]);gl.drawArrays(gl.POINTS,0,d.n)}
let mx=0,my=0,sp=0,t0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
function frame(now){t0??=now;const t=(now-t0)/1000,dpr=Math.min(devicePixelRatio,1.75),W=innerWidth,H=innerHeight;if(cv.width!=W*dpr|0||cv.height!=H*dpr|0){cv.width=W*dpr;cv.height=H*dpr}
gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.024,.078,.06,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);
sp+=(clamp(scrollY/Math.max(1,document.body.scrollHeight-H))-sp)*.07;const grow=reduceMotion?1:Math.min(.42,t*.11)+clamp(sp*2.4)*.65,br=reduceMotion?0:clamp((sp-.45)*3.5);
const an=reduceMotion?.5:.5+sp*5+mx*.5,d=(W>800?16:27)-(reduceMotion?0:Math.sin(sp*Math.PI)*3),eye=[Math.sin(an)*d,5.5+(reduceMotion?0:Math.sin(sp*6)*1.8-my*2),Math.cos(an)*d];
const z=norm(sub(eye,[0,2.4-br,0])),x=norm(cross([0,1,0],z)),y=cross(z,x),f=2.6,as=W/H,off=W>800?.42:0,V=[];
for(let i=0;i<4;i++){const r=i<3?[x[i],y[i],z[i],0]:[-dot(x,eye),-dot(y,eye),-dot(z,eye),1];V.push(r[0]*f/as-r[2]*off,r[1]*f,-r[2]*1.002-r[3]*.2,-r[2])}
gl.uniformMatrix4fv(U.V,false,V);gl.uniform3fv(U.eye,eye);
const I=model();draw(soil,I);draw(top,I);grass.forEach(M=>draw(blade,M));
limbs.forEach(l=>{const k=Math.floor(clamp((grow-l.start)/l.dur)*40);if(k)draw(l.m,I,{n:k*l.m.per})});
leaves.forEach((l,i)=>{const k=clamp((grow-l.start)*7);if(k)draw(leaf,model(l.at,reduceMotion?l.r:add(l.r,[Math.sin(t*1.7+i)*.1,0,0]),k*l.s))});
ends.forEach((e,i)=>{const k=clamp((grow-.85-i*.008)*9);if(k)draw(ball,model(add(e,[0,-.2,0]),[0,0,0],k*.24),{glow:.15})});
if(sp>.03)fall.forEach(([px,py,pz,v,o])=>{const h=((py-t*v)%9+9)%9;draw(leaf,model([px+Math.sin(t+o),h,pz],[t*v*2+o,t*.7,o],.32),{tint:[3,1.25,.4]})});
bits.forEach(([a,r,dp,s])=>{if(br)draw(ball,model([Math.cos(a)*r*(r>4?1.02:1),.12-br*dp,Math.sin(a)*r*(r>4?1.02:1)],[a+t,dp,0],.075*s*br),{glow:.8,tint:[1.1,3,3]})});
gl.depthMask(false);if(br<1)draw(film,I,{al:.34*(1-br),glow:.2});
gl.blendFunc(gl.SRC_ALPHA,gl.ONE);points(rain,model([0,-((t*7)%11),0]),110*dpr);points(rain,model([0,11-((t*7)%11),0]),110*dpr);points(pollen,model([0,Math.sin(t*.5)*.3,0],[0,t*.04,0]),190*dpr);
if(!reduceMotion&&!document.hidden)rafId=requestAnimationFrame(frame)}let rafId=0;if(reduceMotion){frame(10000)}else{rafId=requestAnimationFrame(frame);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(rafId)cancelAnimationFrame(rafId);rafId=0}else if(!rafId)rafId=requestAnimationFrame(frame)})}})();
