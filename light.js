/* Lee Homes light: baked bounce light, true floor reflections and a photographic finish for walk.js */
const Light = (() => {
const T = THREE;
const V3 = () => new T.Vector3();
const U = {uLM:{value:null},uPA:{value:null},uPB:{value:null},uVo:{value:V3()},uVs:{value:new T.Vector3(1,1,1)},uMax:{value:new T.Vector2(1,1)},uOn:{value:0},uSky:{value:new T.Color()},uGnd:{value:new T.Color()},uRef:{value:null},uRM:{value:new T.Matrix4()},uRon:{value:0}};

/* every standard material takes its ambient light from the bake, and floors and water reflect the real room */
function patch(m){
  if(!m.isMeshStandardMaterial||m.userData.lit)return;m.userData.lit=1;const fl=m.userData.floor?1:0,wa=m.userData.water?1:0,gr=m.userData.grass?1:0;
  m.customProgramCacheKey=()=>'lee'+fl+wa+gr;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='attribute vec2 lm;varying vec2 vLm;varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 lwp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      lwp=instanceMatrix*lwp;vLm=vec2(-1.);
      #else
      vLm=lm;
      #endif
      vWp=(modelMatrix*lwp).xyz;`);
    s.fragmentShader=`uniform sampler2D uLM,uRef;uniform highp sampler3D uPA,uPB;uniform vec3 uVo,uVs,uSky,uGnd;uniform vec2 uMax;uniform float uOn,uRon;uniform mat4 uRM;varying vec2 vLm;varying vec3 vWp;
      vec3 leeE(vec3 n){vec3 o=mix(uGnd,uSky,n.y*.5+.5);if(uOn<.5)return o;
        if(vLm.x>=0.){vec3 c=texture2D(uLM,vLm).rgb;return c*c*c*uMax.x;}
        vec3 q=(vWp+n*.24-uVo)/uVs,e=min(q,1.-q)*uVs;float w=clamp(min(e.x,min(e.z,(1.-q.y)*uVs.y))/1.2,0.,1.);if(w<=0.)return o;
        q=clamp(q,0.,1.);vec3 a=texture(uPA,q).rgb,r=(texture(uPB,q).rgb*2.-1.)*2.;a=a*a*a*uMax.y;return mix(o,a*max(.12,1.+dot(r,n)),w);}
      float leeN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1,0),vec2(12.99,78.23)),dot(i+vec2(0,1),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      `+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(gr?'diffuseColor.rgb*=.62+.5*leeN(vWp.xz*.55)+.28*leeN(vWp.xz*2.7);':''))
      .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
      {vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);vec3 E=leeE(wn);irradiance=E;iblIrradiance=vec3(0.);
      ${fl||wa?`if(uRon>.5&&${wa?'true':'wn.y>.7&&abs(vWp.y)<.06'}){vec4 p=uRM*vec4(vWp,1.);vec2 u=p.xy/p.w+(wn.xz)*${wa?'.09':'.05'};float R=material.roughness,d=length(vViewPosition);
        vec3 c=vec3(0.);float ph=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,sp=R*R*.26/(1.+d*.12)+.0006;
        for(int i=0;i<8;i++){float a=ph+float(i)*2.4,r=sqrt((float(i)+.5)/8.);c+=min(textureLod(uRef,u+vec2(cos(a)*.7,sin(a)*1.5)*r*sp,R*4.5).rgb,vec3(6.));}
        radiance=c/8.;}`:`radiance*=mix(.3,1.,clamp(dot(E,vec3(.6)),0.,1.));`}}`)}}

/* ── full screen passes ── */
let R,quad,qc,qs,main,ao1,ao2,blo=[],ref,M,rc,w0=0,h0=0,q;
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sm=(u,f)=>new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,x])=>[k,{value:x}])),vertexShader:VS,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false,toneMapped:false});
const hf={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
function init(r,hi){R=r;q={ao:true,ref:true};qs=new T.Scene();qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;qs.add(quad);rc=new T.PerspectiveCamera();w0=0;
  main=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:hi?4:2,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});
  ao1=new T.WebGLRenderTarget(4,4,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});ao2=ao1.clone();blo=[0,1,2,3,4].map(()=>new T.WebGLRenderTarget(4,4,hf));
  ref=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  M={ao:sm({d:null,P:new T.Matrix4(),I:new T.Matrix4(),px:new T.Vector2()},`uniform highp sampler2D d;uniform mat4 P,I;uniform vec2 px;
      vec3 vp(vec2 u){vec4 p=I*vec4(vec3(u,texture2D(d,u).x)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=vp(v);vec2 w=px*3.;if(-p.z>70.){gl_FragColor=vec4(1.);return;}
      vec3 a=vp(v+vec2(w.x,0.))-p,b=p-vp(v-vec2(w.x,0.)),c=vp(v+vec2(0.,w.y))-p,e=p-vp(v-vec2(0.,w.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float ph=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,rad=.55,s=0.,R=min(rad*P[1][1]*.5/-p.z,.22);
      for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,g=ph+float(i)*2.4;vec2 o=v+vec2(cos(g)*px.x/px.y,sin(g))*R*t;if(o!=clamp(o,0.,1.))continue;vec3 k=vp(o)-p;float l=dot(k,k);s+=max(0.,dot(k,n)-.012+p.z*.0015-.06*sqrt(l))/(l+.012)*smoothstep(rad*rad,0.,l)*t;}
      gl_FragColor=vec4(vec3(clamp(1.-s*.2,0.,1.)),1.);}`),
    bl:sm({t:null,d:null,s:new T.Vector2()},`uniform sampler2D t;uniform highp sampler2D d;uniform vec2 s;float z(vec2 u){return 1./(1.0001-texture2D(d,u).x);}
      void main(){float c=z(v),a=0.,w=0.;for(int i=-4;i<5;i++){vec2 u=v+s*float(i);float k=exp(-float(i*i)*.09)*max(0.,1.-abs(z(u)-c)/c*9.)+1e-4;a+=texture2D(t,u).x*k;w+=k;}gl_FragColor=vec4(vec3(a/w),1.);}`),
    dn:sm({t:null,s:new T.Vector2(),f:0,e:1},`uniform sampler2D t;uniform vec2 s;uniform float f,e;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(texture2D(t,v+vec2(x,y)*s).rgb,vec3(30.));c*=.25;if(f>.5){float l=max(c.r,max(c.g,c.b))*e;c*=smoothstep(.9,3.,l);}gl_FragColor=vec4(c,1.);}`),
    up:sm({t:null,s:new T.Vector2()},`uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)if(x!=0||y!=0)c+=texture2D(t,v+vec2(x,y)*s).rgb*((x==0||y==0)?2.:1.);gl_FragColor=vec4(c/16.,1.);}`),
    out:sm({t:null,a:null,b:null,e:1,ao:1,tm:0,asp:1},`uniform sampler2D t,a,b;uniform float e,ao,tm,asp;
      vec3 agx(vec3 c){c=mat3(.842479,.0423282,.0423757,.0784336,.8784686,.0784336,.0792237,.0791661,.879143)*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;
        c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.22));c=l+(c-l)*1.05;
        return mat3(1.196879,-.0528969,-.0529716,-.0980209,1.1519031,-.0980435,-.0990297,-.0989612,1.1510737)*c;}
      void main(){vec3 c=texture2D(t,v).rgb;float o=mix(1.,texture2D(a,v).x,ao);c*=mix(vec3(o),vec3(1.),vec3(.1,.04,.0)*(1.-o));c+=texture2D(b,v).rgb*.14;
        vec2 p=(v-.5)*vec2(min(asp,1.4),1.);c*=1.-dot(p,p)*.34;c=agx(c*e);
        float g=fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(clamp(c,0.,1.)+(g-.5)*.016,1.);}`)}}
function pass(m,t){quad.material=m;R.setRenderTarget(t);R.render(qs,qc)}
function size(w,h){if(w===w0&&h===h0)return;w0=w;h0=h;main.setSize(w,h);const a=w>>1,b=h>>1;ao1.setSize(a,b);ao2.setSize(a,b);ref.setSize(a,b);blo.forEach((t,i)=>t.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1)))}
const pl=new T.Plane(),cl=new T.Vector4(),qv=new T.Vector4();
function mirror(scene,cam){const y=0;rc.fov=cam.fov;rc.aspect=cam.aspect;rc.near=cam.near;rc.far=cam.far;rc.updateProjectionMatrix();
  const e=cam.matrixWorld,p=V3().setFromMatrixPosition(e),d=V3(),up=new T.Vector3(0,1,0).transformDirection(e);cam.getWorldDirection(d);
  p.y=2*y-p.y;d.y*=-1;up.y*=-1;rc.position.copy(p);rc.up.copy(up);rc.lookAt(p.add(d));rc.updateMatrixWorld();rc.matrixWorldInverse.copy(rc.matrixWorld).invert();
  U.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  pl.setComponents(0,1,0,-y-.004).applyMatrix4(rc.matrixWorldInverse);cl.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=rc.projectionMatrix,m=P.elements;
  qv.set((Math.sign(cl.x)+m[8])/m[0],(Math.sign(cl.y)+m[9])/m[5],-1,(1+m[10])/m[14]);cl.multiplyScalar(2/cl.dot(qv));m[2]=cl.x;m[6]=cl.y;m[10]=cl.z+1;m[14]=cl.w;P.elements=m;rc.projectionMatrixInverse.copy(P).invert();
  U.uRon.value=0;R.setRenderTarget(ref);R.clear();R.render(scene,rc);U.uRef.value=ref.texture;U.uRon.value=1}
function render(scene,cam,exp,t,noref){const s=R.getDrawingBufferSize(new T.Vector2());size(s.x,s.y);
  if(q.ref&&!noref)mirror(scene,cam);else U.uRon.value=0;
  R.setRenderTarget(main);R.clear();R.render(scene,cam);U.uRef.value=null;
  if(q.ao){let u=M.ao.uniforms;u.d.value=main.depthTexture;u.P.value.copy(cam.projectionMatrix);u.I.value.copy(cam.projectionMatrixInverse);u.px.value.set(1/s.x,1/s.y);pass(M.ao,ao1);
    u=M.bl.uniforms;u.d.value=main.depthTexture;u.t.value=ao1.texture;u.s.value.set(2/s.x,0);pass(M.bl,ao2);u.t.value=ao2.texture;u.s.value.set(0,2/s.y);pass(M.bl,ao1)}
  let u=M.dn.uniforms,src=main;blo.forEach((b,i)=>{u.t.value=src.texture;u.s.value.set(.5/src.width,.5/src.height);u.f.value=i?0:1;u.e.value=exp;pass(M.dn,b);src=b});
  M.up.blending=T.AdditiveBlending;M.up.transparent=true;const ac=R.autoClear;R.autoClear=false;for(let i=4;i>0;i--){M.up.uniforms.t.value=blo[i].texture;M.up.uniforms.s.value.set(1/blo[i].width,1/blo[i].height);pass(M.up,blo[i-1])}R.autoClear=ac;
  u=M.out.uniforms;u.t.value=main.texture;u.a.value=ao1.texture;u.b.value=blo[0].texture;u.e.value=exp;u.ao.value=q.ao?1:0;u.tm.value=t*60%97|0;u.asp.value=s.x/s.y;pass(M.out,null)}

/* ── baked files ── */
const meta={},cache={};
const img=src=>new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src=src});
async function load(id,mode,charts){const k=id+'-'+mode;if(cache[k])return cache[k];
  const m=meta[id]=meta[id]||await fetch(`bake/${id}.json`).then(r=>{if(!r.ok)throw r.status;return r.json()});if(m.n!==charts)throw Error('light files do not match this house');
  const[a,p]=await Promise.all([img(`bake/${k}.webp`),img(`bake/${k}-p.webp`)]);
  const c=document.createElement('canvas');c.width=p.width;c.height=p.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(p,0,0);const d=g.getImageData(0,0,c.width,c.height).data,[X,Y,Z]=m.dim,n=X*Y*Z*4;
  return cache[k]={m,img:a,max:m.max[mode],A:d.slice(0,n),B:d.slice(n,n*2)}}
function apply(b){const t=new T.Texture(b.img);t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.needsUpdate=true;const[X,Y,Z]=b.m.dim;
  const v=a=>{const t=new T.Data3DTexture(new Uint8Array(a),X,Y,Z);t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.needsUpdate=true;return t};
  free();U.uLM.value=t;U.uPA.value=v(b.A);U.uPB.value=v(b.B);U.uMax.value.set(...b.max);const s=b.m.step;U.uVo.value.set(...b.m.org.map((o,i)=>o-s[i]/2));U.uVs.value.set(X*s[0],Y*s[1],Z*s[2]);U.uOn.value=1;U.b=b}
function free(){for(const k of['uLM','uPA','uPB']){U[k].value&&U[k].value.dispose();U[k].value=null}U.uOn.value=0;U.b=null}
function lum(p){const b=U.b;if(!b)return null;const m=b.m,c=[p.x,p.y,p.z].map((v,i)=>Math.round((v-m.org[i])/m.step[i]));if(c.some((v,i)=>v<0||v>=m.dim[i]))return null;const i=((c[2]*m.dim[1]+c[1])*m.dim[0]+c[0])*4,f=x=>(x/255)**3*b.max[1];return f(b.A[i])*.21+f(b.A[i+1])*.72+f(b.A[i+2])*.07}
function dispose(){free();U.uRef.value=null;[main,ao1,ao2,ref,...blo].forEach(t=>t.dispose());main.depthTexture.dispose();Object.values(M).forEach(m=>m.dispose());quad.geometry.dispose()}
return{U,patch,init,render,load,apply,free,lum,dispose,get q(){return q}};
})();
