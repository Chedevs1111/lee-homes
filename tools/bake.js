/* Traces the light for the 3D walkthroughs and writes bake/. Run after changing houses.js or walk.js:
   node tools/bake.js [house] [rays]   (needs Python with Pillow for the final image files) */
const {Worker,isMainThread,workerData,parentPort}=require('worker_threads'),fs=require('fs'),path=require('path'),vm=require('vm'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..'),ML=['day','dusk','night'],PI=Math.PI;
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<.04045?c/12.92:((c+.055)/1.055)**2.4});

/* ── scene: the same build the browser runs, as triangles ── */
function scene(id){
  const ctx=new Proxy({},{get:(_,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):/Gradient/.test(k)?()=>({addColorStop(){}}):()=>{},set:()=>true});
  const g={document:{createElement:()=>({getContext:()=>ctx}),getElementById:()=>null,createElementNS:()=>({})},console:{warn(){},log:console.log,error:console.error},performance,setTimeout};g.window=g.self=g;g.globalThis=g;vm.createContext(g);
  for(const f of['vendor/three.min.js','houses.js','light.js','walk.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),g);
  const{S,P,mats,MODES}=vm.runInContext('Walk',g).plan(id),L=P.look,key=new Map(Object.entries(mats).map(([k,m])=>[m,k]));
  const alb={wall:lin(L.wall),ceil:[.8,.79,.76],skirt:lin(L.wall),fascia:lin(L.fascia),oak:[.45,.31,.18],soft:lin(L.soft).map(x=>x*.85),accent:lin(L.accent).map(x=>x*.85),white:[.8,.78,.74],linen:[.76,.72,.65],wood:lin(L.wood),bark:[.16,.12,.09],soffit:[.36,.22,.12],dark:[.02,.02,.02],metal:[.4,.3,.18],steel:[.3,.3,.31],frame:[.02,.02,.02],marb:[.8,.78,.74],stone:[.36,.29,.22],conc:[.32,.3,.28],mirror:[.6,.6,.6],grass:[.09,.12,.045],drive:[.26,.23,.19],hedge:[.04,.06,.03],basin:[.35,.6,.6],leather:[.19,.085,.04],black:[.01,.01,.01],water:[.1,.3,.32]};
  const fl={oak:[.45,.31,.18],oakdark:[.16,.09,.05],marble:[.78,.75,.7],slate:[.09,.085,.08]};alb.floor=fl[L.floor];alb.tile=fl[L.tile];alb.deck=L.concrete?[.22,.14,.08]:[.6,.54,.46];
  const pos=[],mat=[],pal=[];for(const G of[S.body,S.top])for(const o of G.children){const k=key.get(o.material)||'';if(/^(lit|flame|city)$/.test(k))continue;const a=k==='glass'?[-1,-1,-1]:alb[k]||(o.material.userData.c?lin(o.material.userData.c).map(x=>x*.9):[.35,.34,.31]);pal.push(...a);const i=pal.length/3-1,p=o.geometry.attributes.position.array;
    for(let t=0;t<p.length;t+=9){let far=false;for(let j=0;j<9;j+=3)if(Math.abs(p[t+j])>700||p[t+j+1]<-60)far=true;if(far&&!P.up)far=false;if(far)continue;for(let j=0;j<9;j++)pos.push(p[t+j]);mat.push(i)}}
  return{pos:new Float32Array(pos),mat:new Uint16Array(mat),pal,charts:S.charts,H:S.lmH,glow:S.glow,P,MODES}}

/* ── bounding volume tree ── */
function tree(pos,mat){const n=mat.length,idx=new Uint32Array(n).map((_,i)=>i),c=new Float32Array(n*3),lo=new Float32Array(n*3),hi=new Float32Array(n*3);
  for(let i=0;i<n;i++)for(let a=0;a<3;a++){const x=pos[i*9+a],y=pos[i*9+3+a],z=pos[i*9+6+a];lo[i*3+a]=Math.min(x,y,z);hi[i*3+a]=Math.max(x,y,z);c[i*3+a]=(lo[i*3+a]+hi[i*3+a])/2}
  const box=[],info=[];const area=b=>{const x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2];return x<0?0:x*y+y*z+z*x},E=()=>[1e9,1e9,1e9,-1e9,-1e9,-1e9],gr=(b,i)=>{for(let a=0;a<3;a++){if(lo[i*3+a]<b[a])b[a]=lo[i*3+a];if(hi[i*3+a]>b[a+3])b[a+3]=hi[i*3+a]}},un=(b,d)=>{for(let a=0;a<3;a++){b[a]=Math.min(b[a],d[a]);b[a+3]=Math.max(b[a+3],d[a+3])}};
  const rec=(s,e)=>{const me=info.length/2,b=E();info.push(0,0);let cl=[1e9,1e9,1e9],ch=[-1e9,-1e9,-1e9];for(let i=s;i<e;i++){gr(b,idx[i]);for(let a=0;a<3;a++){const v=c[idx[i]*3+a];cl[a]=Math.min(cl[a],v);ch[a]=Math.max(ch[a],v)}}box.push(...b);
    if(e-s>3){let best=1e30,ba=-1,bs=0;for(let a=0;a<3;a++){const w=ch[a]-cl[a];if(w<1e-5)continue;const B=Array.from({length:12},()=>[0,E()]);for(let i=s;i<e;i++){const k=Math.min(11,(c[idx[i]*3+a]-cl[a])/w*12|0);B[k][0]++;gr(B[k][1],idx[i])}
        for(let k=1;k<12;k++){const l=E(),r=E();let nl=0,nr=0;B.forEach((q,j)=>{if(!q[0])return;if(j<k){nl+=q[0];un(l,q[1])}else{nr+=q[0];un(r,q[1])}});const v=nl*area(l)+nr*area(r);if(nl&&nr&&v<best){best=v;ba=a;bs=cl[a]+w*k/12}}}
      if(ba>=0){let i=s,j=e-1;while(i<=j){if(c[idx[i]*3+ba]<bs)i++;else{const t=idx[i];idx[i]=idx[j];idx[j--]=t}}if(i>s&&i<e){rec(s,i);info[me*2]=-1;info[me*2+1]=rec(i,e);return me}}}
    info[me*2]=s;info[me*2+1]=e-s;return me};rec(0,n);
  const tri=new Float32Array(n*9),tm=new Uint16Array(n);for(let k=0;k<n;k++){const i=idx[k]*9;for(let a=0;a<3;a++){tri[k*9+a]=pos[i+a];tri[k*9+3+a]=pos[i+3+a]-pos[i+a];tri[k*9+6+a]=pos[i+6+a]-pos[i+a]}tm[k]=mat[idx[k]]}
  return{box:new Float32Array(box),info:new Int32Array(info),tri,tm}}
const share=a=>{const s=new a.constructor(new SharedArrayBuffer(a.byteLength));s.set(a);return s};

/* ── main ── */
if(isMainThread){(async()=>{
  const only=process.argv[2]&&process.argv[2]!=='all'?[process.argv[2]]:['ridge','sandhurst','penthouse'],N=+process.argv[3]||160,nw=6;fs.mkdirSync(path.join(ROOT,'bake'),{recursive:true});
  for(const id of only){const t0=Date.now(),s=scene(id),B=tree(s.pos,s.mat),b=s.P.box,d=s.P.deck,x0=Math.min(b[0],d[0])-.5,z0=d[1]-.5,x1=Math.max(b[2],d[0]+d[2])+.5,z1=b[3]+1.5,dim=[Math.ceil((x1-x0)/.5),8,Math.ceil((z1-z0)/.5)],step=[.5,.55,.5],org=[x0+.25,.12,z0+.25];
    console.log(id,s.mat.length,'triangles',s.charts.length,'surfaces',`1024x${s.H}`,s.glow.length,'lamps',dim.join('x'),'grid');
    const tex=share(new Float32Array(1024*s.H*9)),ok=share(new Uint8Array(1024*s.H)),np=dim[0]*dim[1]*dim[2],pr=share(new Float32Array(np*18)),pk=share(new Uint8Array(np)),next=new Int32Array(new SharedArrayBuffer(8));
    const data={box:share(B.box),info:share(B.info),tri:share(B.tri),tm:share(B.tm),pal:s.pal,charts:s.charts,glow:s.glow,modes:ML.map(k=>s.MODES[k]),N,tex,ok,pr,pk,dim,step,org,next};
    await Promise.all(Array.from({length:nw},(_,i)=>new Promise((y,n)=>new Worker(__filename,{workerData:{...data,i}}).on('message',m=>console.log(m)).on('error',n).on('exit',y))));
    finish(id,s,{tex,ok,pr,pk,dim,step,org});console.log(id,'done in',Math.round((Date.now()-t0)/1000)+'s')}})()}
function finish(id,s,{tex,ok,pr,pk,dim,step,org}){const W=1024,H=s.H,meta={n:s.charts.length,h:H,dim,step,org,max:{}},tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'lee-bake-'));
  // fill hidden texels from their neighbours, then smooth inside each surface
  for(const c of s.charts){const n=c.w*c.h,at=(x,y)=>(c.y+y)*W+c.x+x;for(let pass=0;pass<60;pass++){const add=[];for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){if(ok[at(x,y)])continue;const v=new Float64Array(9);let k=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=c.w||Y>=c.h||!ok[at(X,Y)])continue;k++;for(let q=0;q<9;q++)v[q]+=tex[at(X,Y)*9+q]}if(k)add.push([at(x,y),v.map(z=>z/k)])}if(!add.length)break;for(const[a,v]of add){ok[a]=1;tex.set(v,a*9)}}
    const g=[.25,.5,.25];for(let pass=0;pass<2;pass++){const src=new Float32Array(n*9);for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++)for(let q=0;q<9;q++)src[(y*c.w+x)*9+q]=tex[at(x,y)*9+q];for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++)for(let q=0;q<9;q++){let v=0,w=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=c.w||Y>=c.h)continue;const k=g[i+1]*g[j+1];v+=src[(Y*c.w+X)*9+q]*k;w+=k}tex[at(x,y)*9+q]=v/w}}
    // one texel of bleed
    for(let y=0;y<=c.h;y++)for(let x=0;x<=c.w;x++)if((x===c.w||y===c.h)&&c.x+x<W&&c.y+y<H){const a=at(x,y),f=at(Math.min(x,c.w-1),Math.min(y,c.h-1));for(let q=0;q<9;q++)tex[a*9+q]=tex[f*9+q]}}
  const[X,Y,Z]=dim;for(let pass=0;pass<40;pass++){const add=[];for(let i=0;i<pk.length;i++){if(pk[i])continue;const x=i%X,y=(i/X|0)%Y,z=i/(X*Y)|0,v=new Float64Array(18);let k=0;for(const[a,b,c]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const p=x+a,q=y+b,r=z+c,j=(r*Y+q)*X+p;if(p<0||q<0||r<0||p>=X||q>=Y||r>=Z||!pk[j])continue;k++;for(let e=0;e<18;e++)v[e]+=pr[j*18+e]}if(k)add.push([i,v.map(z=>z/k)])}if(!add.length)break;for(const[i,v]of add){pk[i]=1;pr.set(v,i*18)}}
  const top=(a,f)=>{const l=[];for(let i=0;i<a.length;i+=f)l.push(a[i]);l.sort((x,y)=>x-y);return Math.max(.2,l[l.length*.9985|0])},dz=()=>Math.random()-.5;
  ML.forEach((k,m)=>{const ch=[],cp=[];for(const c of s.charts)for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++)ch.push(tex[((c.y+y)*W+c.x+x)*9+m*3]);for(let i=0;i<pk.length;i++)cp.push(pr[i*18+m*6]);const a=top(ch,1),b=top(cp,1);meta.max[k]=[+a.toFixed(4),+b.toFixed(4)];
    const o=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)for(let q=0;q<3;q++)o[i*3+q]=Math.max(0,Math.min(255,Math.cbrt(tex[i*9+m*3+q]/a)*255+.5+dz()));fs.writeFileSync(path.join(tmp,`${id}-${k}.ppm`),Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),o]));
    const w=X*Y,p=Buffer.alloc(w*Z*2*3);for(let i=0;i<pk.length;i++)for(let q=0;q<3;q++){p[i*3+q]=Math.min(255,Math.cbrt(pr[i*18+m*6+q]/b)*255+.5);p[(w*Z+i)*3+q]=Math.max(0,Math.min(255,(pr[i*18+m*6+3+q]/4+.5)*255+.5))}fs.writeFileSync(path.join(tmp,`${id}-${k}-p.ppm`),Buffer.concat([Buffer.from(`P6 ${w} ${Z*2} 255\n`),p]))});
  fs.writeFileSync(path.join(ROOT,'bake',id+'.json'),JSON.stringify(meta));
  execFileSync('python3',['-c',"import sys,glob,os\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+'/*.ppm'):\n n=os.path.basename(f)[:-4];p=n.endswith('-p');Image.open(f).save(sys.argv[2]+'/'+n+'.webp',lossless=p,quality=100 if p else 90,method=5,exact=True)",tmp,path.join(ROOT,'bake')]);fs.rmSync(tmp,{recursive:true})}

/* ── worker: path tracing ── */
if(!isMainThread){const{box,info,tri,tm,pal,charts,glow,modes,N,tex,ok,pr,pk,dim,step,org,next,i:wi}=workerData;
  let sd=(wi+1)*7919;const R=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const stk=new Int32Array(96);let hT=0,hI=-1;
  function hit(ox,oy,oz,dx,dy,dz,max,any){const ix=1/dx,iy=1/dy,iz=1/dz;let sp=0;stk[sp++]=0;hT=max;hI=-1;while(sp){const n=stk[--sp],b=n*6;let a=(box[b]-ox)*ix,c=(box[b+3]-ox)*ix,lo=a<c?a:c,hi=a<c?c:a;a=(box[b+1]-oy)*iy;c=(box[b+4]-oy)*iy;if(a>c){const t=a;a=c;c=t}if(a>lo)lo=a;if(c<hi)hi=c;a=(box[b+2]-oz)*iz;c=(box[b+5]-oz)*iz;if(a>c){const t=a;a=c;c=t}if(a>lo)lo=a;if(c<hi)hi=c;if(hi<0||lo>hi||lo>hT)continue;
      const s=info[n*2],e=info[n*2+1];if(s<0){stk[sp++]=e;stk[sp++]=n+1;continue}
      for(let k=s;k<s+e;k++){if(pal[tm[k]*3]<0)continue;const i=k*9,ax=tri[i+3],ay=tri[i+4],az=tri[i+5],bx=tri[i+6],by=tri[i+7],bz=tri[i+8],px=dy*bz-dz*by,py=dz*bx-dx*bz,pz=dx*by-dy*bx,det=ax*px+ay*py+az*pz;if(det>-1e-9&&det<1e-9)continue;const q=1/det,tx=ox-tri[i],ty=oy-tri[i+1],tz=oz-tri[i+2],u=(tx*px+ty*py+tz*pz)*q;if(u<0||u>1)continue;const qx=ty*az-tz*ay,qy=tz*ax-tx*az,qz=tx*ay-ty*ax,v=(dx*qx+dy*qy+dz*qz)*q;if(v<0||u+v>1)continue;const t=(bx*qx+by*qy+bz*qz)*q;if(t>1e-4&&t<hT){hT=t;hI=k;if(any)return true}}}return hI>=0}
  const sky=modes.map(m=>m.sky.map(h=>lin(h).map(x=>x*m.k))),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  const suns=modes.map(m=>{const l=Math.hypot(...m.sp);return{d:m.sp.map(x=>x/l),c:lin(m.sun).map(x=>x*m.si)}});
  const cell=new Map(),near=(x,y,z)=>{const k=(x+200|0)*1000+(z+200|0);let l=cell.get(k);if(!l){const cx=(x+200|0)-199.5,cz=(z+200|0)-199.5;l=glow.filter(g=>Math.hypot(g[0]-cx,g[2]-cz)<8);cell.set(k,l)}return l};
  const LF=[0,0,0],lampF=k=>{for(let m=0;m<3;m++)LF[m]=k===2?(m?1:0):modes[m].l};
  const geo=(g,x,y,z,nx,ny,nz)=>{const a=g[0]-x,b=g[1]-y,c=g[2]-z,d2=a*a+b*b+c*c+.01,d=Math.sqrt(d2),co=nx===undefined?1:(a*nx+b*ny+c*nz)/d;if(co<=0)return 0;let f=co/d2;if(g[6]===1){const q=b/d;if(q<=0)return 0;f*=q*q*q*q*1.15}return f};
  const see=(g,x,y,z)=>{const r=.07,a=g[0]+(R()-.5)*r*2-x,b=g[1]+(R()-.5)*r-y,c=g[2]+(R()-.5)*r*2-z,d=Math.sqrt(a*a+b*b+c*c);return!hit(x,y,z,a/d,b/d,c/d,d-.06,true)};
  const acc=new Float64Array(9),W=new Float64Array(64);
  // light leaving the first thing a ray meets, for all three times of day at once
  function trace(ox,oy,oz,dx,dy,dz,out){out.fill(0);let tr=1,tg=1,tb=1;for(let bo=0;bo<4;bo++){if(!hit(ox,oy,oz,dx,dy,dz,2000,false)){for(let m=0;m<3;m++){const s=sky[m],y=Math.max(dy,0),p=ss(0,.22,y),q=ss(.15,.75,y),dn=dy<0?.35:1;for(let c=0;c<3;c++){const k=s[2][c]+(s[1][c]-s[2][c])*p;out[m*3+c]+=(k+(s[0][c]-k)*q)*dn*(c?c>1?tb:tg:tr)}}return 0}
      const i=hI*9,t=hT;let nx=tri[i+4]*tri[i+8]-tri[i+5]*tri[i+7],ny=tri[i+5]*tri[i+6]-tri[i+3]*tri[i+8],nz=tri[i+3]*tri[i+7]-tri[i+4]*tri[i+6];const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const back=nx*dx+ny*dy+nz*dz>0;if(back&&bo===0&&t<.6)return 1;if(back){nx=-nx;ny=-ny;nz=-nz}const p=tm[hI]*3;
      ox+=dx*t+nx*.002;oy+=dy*t+ny*.002;oz+=dz*t+nz*.002;tr*=pal[p];tg*=pal[p+1];tb*=pal[p+2];
      for(let m=0;m<2;m++){const s=suns[m],co=s.d[0]*nx+s.d[1]*ny+s.d[2]*nz;if(co>0&&!hit(ox,oy,oz,s.d[0],s.d[1],s.d[2],400,true)){const k=co/PI;out[m*3]+=tr*s.c[0]*k;out[m*3+1]+=tg*s.c[1]*k;out[m*3+2]+=tb*s.c[2]*k}}
      const L=near(ox,oy,oz);let sum=0;const n=Math.min(64,L.length);for(let j=0;j<n;j++)sum+=W[j]=geo(L[j],ox,oy,oz,nx,ny,nz)*(L[j][3]+L[j][4]+L[j][5]);if(sum>1e-5){let r=R()*sum,j=0;while(j<n-1&&(r-=W[j])>0)j++;const g=L[j];if(W[j]>0&&see(g,ox,oy,oz)){const k=geo(g,ox,oy,oz,nx,ny,nz)*sum/W[j]/PI;lampF(g[6]);for(let m=0;m<3;m++){const f=k*LF[m];out[m*3]+=tr*g[3]*f;out[m*3+1]+=tg*g[4]*f;out[m*3+2]+=tb*g[5]*f}}}
      if(bo===3)return 0;const u=R()*2*PI,z=R()*2-1,h=Math.sqrt(1-z*z);dx=nx+h*Math.cos(u);dy=ny+h*Math.sin(u);dz=nz+z;const q=Math.hypot(dx,dy,dz)||1;dx/=q;dy/=q;dz/=q}return 0}
  const o=new Float64Array(9);
  for(;;){const ci=Atomics.add(next,0,1);if(ci>=charts.length)break;const c=charts[ci],[nx,ny,nz]=c.n,t1=Math.abs(nx)>.5?[0,1,0]:[1,0,0],ux=t1[1]*nz-t1[2]*ny,uy=t1[2]*nx-t1[0]*nz,uz=t1[0]*ny-t1[1]*nx,vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux;
    for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){const a=(c.y+y)*1024+c.x+x;acc.fill(0);let bad=0;const P=(ju,jv)=>{const u=Math.min(1,Math.max(0,(x+ju)/(c.w-1))),v=Math.min(1,Math.max(0,(y+jv)/(c.h-1)));return[0,1,2].map(k=>c.o[k]+c.u[k]*u+c.v[k]*v+c.n[k]*.004)};
      const g=Math.sqrt(N)|0;let n=0,p=P(0,0);for(let i=0;i<g;i++){if(i===3&&bad>g*1.5)break;p=P((R()-.5)*.8,(R()-.5)*.8);for(let j=0;j<g;j++){const r=Math.sqrt((i+R())/g),f=2*PI*(j+R())/g,q=Math.sqrt(1-r*r),e=r*Math.cos(f),h=r*Math.sin(f);n++;bad+=trace(p[0],p[1],p[2],ux*e+vx*h+nx*q,uy*e+vy*h+ny*q,uz*e+vz*h+nz*q,o);for(let k=0;k<9;k++)acc[k]+=o[k]}}
      if(bad>n*.3)continue;ok[a]=1;for(let k=0;k<9;k++)acc[k]*=PI/(n-bad||1);
      for(const G of near(p[0],p[1],p[2])){const f=geo(G,p[0],p[1],p[2],nx,ny,nz);if(f*(G[3]+G[4])<.004)continue;let v=0;const m=f*G[3]>.15?6:3;for(let s=0;s<m;s++){const q=P(R()-.5,R()-.5);if(see(G,q[0],q[1],q[2]))v++}if(!v)continue;lampF(G[6]);for(let m2=0;m2<3;m2++)for(let k=0;k<3;k++)acc[m2*3+k]+=f*G[3+k]*LF[m2]*v/m}
      for(let k=0;k<9;k++)tex[a*9+k]=acc[k]}}
  const np=pk.length,M=256,Q=new Float64Array(18);for(;;){const s=Atomics.add(next,1,64);if(s>=np)break;for(let i=s;i<Math.min(np,s+64);i++){const x=org[0]+i%dim[0]*step[0],y=org[1]+(i/dim[0]|0)%dim[1]*step[1],z=org[2]+(i/(dim[0]*dim[1])|0)*step[2];Q.fill(0);let bad=0;const l=[0,0,0];
      for(let j=0;j<M;j++){const c=1-2*(j+R())/M,f=j*2.399963+R()*.3,r=Math.sqrt(1-c*c),dx=r*Math.cos(f),dy=c,dz=r*Math.sin(f);bad+=trace(x,y,z,dx,dy,dz,o);for(let m=0;m<3;m++){const k=o[m*3]*.21+o[m*3+1]*.72+o[m*3+2]*.07;l[m]+=k;for(let q=0;q<3;q++)Q[m*6+q]+=o[m*3+q]*PI/M;Q[m*6+3]+=2*PI*k*dx/M;Q[m*6+4]+=2*PI*k*dy/M;Q[m*6+5]+=2*PI*k*dz/M}}
      if(bad>M*.2)continue;pk[i]=1;for(const G of near(x,y,z)){const e=geo(G,x,y,z);if(e*(G[3]+G[4])<.004)continue;let v=0;for(let s=0;s<6;s++)if(see(G,x,y,z))v++;if(!v)continue;lampF(G[6]);const a=G[0]-x,b=G[1]-y,c=G[2]-z,d=Math.hypot(a,b,c)||1;for(let m=0;m<3;m++){const f=Math.min(e,6)*LF[m]*v/6,k=f*(G[3]*.21+G[4]*.72+G[5]*.07);for(let q=0;q<3;q++)Q[m*6+q]+=f*G[3+q]/4;Q[m*6+3]+=k/2*a/d;Q[m*6+4]+=k/2*b/d;Q[m*6+5]+=k/2*c/d}}
      for(let m=0;m<3;m++){const a=Q[m*6]*.21+Q[m*6+1]*.72+Q[m*6+2]*.07;for(let q=3;q<6;q++)Q[m*6+q]=Math.max(-2,Math.min(2,Q[m*6+q]/(a||1)))}pr.set(Q,i*18)}}
}
