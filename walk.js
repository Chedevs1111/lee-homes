/* Lee Homes walkthrough engine: builds a furnished house from PLANS (houses.js) with three.js */
const Walk = (() => {
const T = THREE, RAD = Math.PI/180;
let seed = 7; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647, rr = (a,b) => a+rnd()*(b-a);
let R, cam, S, P, mats, raf, host, ui = {}, st;

/* photographic-looking surfaces are painted from layered noise, so nothing has to be downloaded */
/* ── textures ─────────────────────────────── */
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tx(c,m,srgb=true){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/m,1/m);t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
const shade=(hex,k)=>{const c=new T.Color(hex);c.multiplyScalar(k);return '#'+c.getHexString()};
const fbm=(()=>{const p=new Float32Array(65536);let k=12345;for(let i=0;i<65536;i++){k=(k*16807)%2147483647;p[i]=k/2147483647}
  const n=(x,y,w,o)=>{const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(i,j)=>p[((((j%w)+w)%w)*257+(((i%w)+w)%w)*31+o*977)&65535];return (q(a,b)*(1-u)+q(a+1,b)*u)*(1-v)+(q(a,b+1)*(1-u)+q(a+1,b+1)*u)*v};
  return(x,y,w,o,oct=4)=>{let s=0,a=.5,t=0;for(let i=0;i<oct;i++){s+=a*n(x*w,y*w,w,o+i);t+=a;a*=.5;w*=2}return s/t}})();
const paint=(N,f)=>cv(N,N,g=>{const d=g.createImageData(N,N);for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i+=4){const c=f(x/N,y/N);d.data[i]=c[0];d.data[i+1]=c[1];d.data[i+2]=c[2];d.data[i+3]=255}g.putImageData(d,0,0)});
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const bump=(t,k)=>({map:t,bumpMap:t,bumpScale:k});
const wood=(base,pl=.2,m=2)=>tx(cv(1024,1024,(g,w,h)=>{const n=Math.round(m/pl),pw=w/n;
  for(let i=0;i<n;i++){let y=-rnd()*h*.6;while(y<h){const L=h*rr(.5,.9),tone=rr(.88,1.07);g.save();g.beginPath();g.rect(i*pw,y,pw,L);g.clip();g.fillStyle=shade(base,tone);g.fillRect(i*pw,y,pw,L);
    const cx=i*pw+pw*rr(.2,.8),cat=rnd()<.45;for(let k=0;k<54;k++){g.strokeStyle=`rgba(${rnd()<.62?'48,28,14':'255,238,214'},${rr(.015,.075)})`;g.lineWidth=rr(.4,1.5);const x=i*pw+rnd()*pw,q=cat?(x-cx)*.8:0,j=rr(-3,3);g.beginPath();g.moveTo(x+q,y);g.bezierCurveTo(x+j,y+L*.35,x-j,y+L*.65,x+q*.6,y+L);g.stroke()}
    for(let k=0;k<90;k++){g.fillStyle=`rgba(40,22,10,${rr(.04,.14)})`;g.fillRect(i*pw+rnd()*pw,y+rnd()*L,.8,rr(4,20))}
    g.restore();g.strokeStyle='rgba(30,16,8,.55)';g.lineWidth=1.1;g.strokeRect(i*pw,y,pw,L);y+=L}}}),m);
const marble=(bg,vein,m=3,joint=true)=>{const a=rgb(bg),b=rgb(vein),o=rnd()*60|0;return tx(cv(768,768,(g,w,h)=>{g.drawImage(paint(512,(x,y)=>{const q=fbm(x,y,4,o),r=fbm(x,y,3,o+9),n=fbm(x+(q-.5)*.5,y+(r-.5)*.5,3,o+17,5),k=1-Math.abs(n-.5)*2,e=fbm(x+(r-.5)*.4,y+(q-.5)*.3,6,o+29,4),l=1-Math.abs(e-.5)*2,
    v=Math.min(1,Math.pow(k,26)*1.05*(.3+q)+Math.pow(l,34)*.42*r+Math.max(0,q-.52)*.55);return a.map((c,i)=>c+(b[i]-c)*v*.72)}),0,0,w,h);
  if(joint){g.strokeStyle='rgba(70,64,60,.34)';g.lineWidth=1.4;for(let i=0;i<2;i++){g.strokeRect(0,i*h/2,w/2,h/2);g.strokeRect(w/2,i*h/2,w/2,h/2)}}}),m)};
const weave=(base,m=.16)=>tx(cv(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const n=32,c=w/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(i+j)%2,k=rr(-.07,.07);g.fillStyle=`rgba(${k<0?'0,0,0':'255,255,255'},${Math.abs(k)})`;g.fillRect(i*c,j*c,c,c);g.fillStyle='rgba(0,0,0,.2)';o?g.fillRect(i*c,j*c+c-1.6,c,1.6):g.fillRect(i*c+c-1.6,j*c,1.6,c);g.fillStyle='rgba(255,255,255,.1)';o?g.fillRect(i*c,j*c+1,c,2):g.fillRect(i*c+1,j*c,2,c)}}),m);
const stone=()=>tx(cv(1024,1024,(g,w,h)=>{g.fillStyle='#4e443b';g.fillRect(0,0,w,h);let y=0;while(y<h){const rh=rr(26,64);let x=-rnd()*80;while(x<w){const rw=rr(70,250);const c=['#b7a48b','#a08d76','#c9b89f','#8d7c69','#b09a80','#9c8b7a'][rnd()*6|0];const l=g.createLinearGradient(0,y,0,y+rh);l.addColorStop(0,shade(c,1.12));l.addColorStop(1,shade(c,.74));g.fillStyle=l;g.beginPath();g.roundRect(x+2,y+2,rw-4,rh-4,7);g.fill();for(let k=0;k<14;k++){g.fillStyle=`rgba(${rnd()<.5?'40,30,20':'255,240,220'},.09)`;g.fillRect(x+rnd()*rw*.9,y+rnd()*rh*.9,rr(3,22),rr(2,6))}x+=rw}y+=rh}}),2.4);
const noise=(base,amt,m,n=9000,sz=3,panel)=>tx(cv(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*amt})`;g.fillRect(rnd()*w,rnd()*h,rr(1,sz),rr(1,sz))}if(panel){g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=2;g.strokeRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.35)';for(const[a,b]of[[.12,.15],[.88,.15],[.12,.85],[.88,.85]]){g.beginPath();g.arc(a*w,b*h,5,0,7);g.fill()}}}),m);
const grass=()=>tx(cv(512,512,(g,w,h)=>{g.fillStyle='#55633c';g.fillRect(0,0,w,h);for(let i=0;i<16000;i++){g.strokeStyle=['#46552f','#5f6f42','#74804f','#505f38'][rnd()*4|0];g.globalAlpha=.6;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rr(-3,3),y-rr(3,9));g.stroke()}}),3);
const normalMap=(()=>{let c;return()=>c||(c=(()=>{const N=256,H=new Float32Array(N*N);for(let k=0;k<26;k++){const fx=Math.round(rr(-7,7)),fy=Math.round(rr(-7,7)),p=rnd()*6.3,a=1/(1+Math.hypot(fx,fy));for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]+=a*Math.sin((x*fx+y*fy)/N*6.2832+p)}
  const t=tx(cv(N,N,g=>{const d=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,dx=H[y*N+(x+1)%N]-H[y*N+x],dy=H[((y+1)%N)*N+x]-H[y*N+x];d.data[i]=128-dx*420;d.data[i+1]=128-dy*420;d.data[i+2]=255;d.data[i+3]=255}g.putImageData(d,0,0)}),3,false);return t})())})();
const art=s=>{const keep=seed;seed=s*991+3;const pal=[['#1d4a3d','#c9a868','#f1ebe1','#8a9a86'],['#23322e','#d9c3a0','#f4efe7','#a98d5c'],['#e8e1d6','#2f5a4c','#b9905a','#1b1f1d'],['#c9a868','#3a4a44','#f5f1e9','#9c7a5a']][s%4];
  const c=cv(512,512,(g,w,h)=>{g.fillStyle=pal[2];g.fillRect(0,0,w,h);const k=s%3;
    if(k==0)for(let i=0;i<5;i++){g.fillStyle=pal[i%4];g.globalAlpha=.9;const x=rnd()*w*.7,b=h*rr(.5,1),ww=rr(90,240);g.beginPath();g.moveTo(x,b);g.lineTo(x,b-rr(120,320));g.lineTo(x+ww/2,b-rr(330,430));g.lineTo(x+ww,b-rr(120,320));g.lineTo(x+ww,b);g.fill()}
    if(k==1)for(let i=0;i<7;i++){g.strokeStyle=pal[i%4];g.lineWidth=rr(16,54);g.beginPath();g.arc(w*rr(.2,.8),h*rr(.4,1),rr(60,260),Math.PI*rr(.9,1.1),Math.PI*rr(1.8,2.1));g.stroke()}
    if(k==2){for(let i=0;i<6;i++){g.fillStyle=pal[(i+1)%4];g.globalAlpha=.86;g.beginPath();let y=h*(.2+i*.14);g.moveTo(0,y);for(let x=0;x<=w;x+=64)g.lineTo(x,y+rr(-34,34));g.lineTo(w,h);g.lineTo(0,h);g.fill()}g.fillStyle=pal[3];g.beginPath();g.arc(w*.7,h*.16,44,0,7);g.fill()}
    g.globalAlpha=.06;for(let i=0;i<3000;i++){g.fillStyle=rnd()<.5?'#000':'#fff';g.fillRect(rnd()*w,rnd()*h,3,2)}});
  seed=keep;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const PHOTOS=['c-jacaranda','c-union','c-avenue','c-jhbjac'];
const cityTex=()=>{const N=[],a=cv(512,512,(g,w,h)=>{g.fillStyle='#57545c';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const l=rnd()<.34;N.push(l);g.fillStyle=l?'#b9a98c':['#2b3140','#394154','#242936'][rnd()*3|0];g.fillRect(x*32+4,y*32+6,25,18)}});
  const b=cv(512,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);N.forEach((l,i)=>{if(l){g.fillStyle=['#ffd9a0','#ffe9c8','#cfe0ff','#ffc57d'][i%4];g.globalAlpha=rr(.35,1);g.fillRect(i%16*32+4,(i/16|0)*32+6,25,18)}})});return[tx(a,52),tx(b,52)]};

/* ── materials ────────────────────────────── */
function makeMats(L){
  const s=(o)=>new T.MeshStandardMaterial({roughness:.85,...o});
  const floors={oak:()=>s({...bump(wood('#b79a76'),.5),roughness:.36}),oakdark:()=>s({...bump(wood('#70543f'),.5),roughness:.32}),marble:()=>s({map:marble('#efece7','#8d8780'),roughness:.12}),slate:()=>s({map:marble('#55534f','#9a958c',2.4),roughness:.26})};
  const M={wall:s({map:noise(L.wall,.018,2),roughness:.92}),ceil:s({color:'#f7f5f2'}),skirt:s({color:shade(L.wall,1),roughness:.5}),fascia:s({color:L.fascia,roughness:.5}),
    floor:floors[L.floor](),tile:floors[L.tile](),oak:floors.oak(),deck:L.concrete?s({map:wood('#84694f',.14),roughness:.7}):s({map:marble('#cfc7ba','#a79c8d',2.4),roughness:.62}),
    soft:s({...bump(weave(L.soft),1.2),roughness:1}),accent:s({...bump(weave(L.accent),1.2),roughness:.95}),white:s({color:'#ece8e1',roughness:.5}),linen:s({...bump(weave('#e9e3d8'),1),roughness:1}),
    wood:s({map:wood(L.wood,.5,2),roughness:.46}),bark:s({map:noise('#6f6253',.3,.5,9000,5),roughness:1}),soffit:s({map:wood('#a5825e',.14),roughness:.6}),dark:s({color:'#1d1a1b',roughness:.4}),metal:s({color:'#b79b74',metalness:1,roughness:.28}),steel:s({color:'#8f9094',metalness:1,roughness:.25}),frame:s({color:'#1b1a1c',metalness:.6,roughness:.4}),
    marb:s({map:marble('#f2efea','#77716b',1.8,false),roughness:.1}),stone:s({map:stone(),roughness:.95}),conc:s({map:noise('#9a9692',.07,2.4,9000,4,1),roughness:.85}),
    glass:s({color:'#cfe0e6',transparent:true,opacity:.14,roughness:.02,metalness:.2,depthWrite:false}),mirror:s({color:'#dfe3e6',metalness:1,roughness:.03}),
    grass:s({map:grass(),roughness:1}),drive:s({map:noise('#8b8178',.12,1.2,14000,4),roughness:1}),hedge:s({map:grass(),color:'#8fae83',roughness:1}),basin:s({map:marble('#7cc3c7','#3f8e98',1.2),roughness:.4}),leather:s({...bump(noise('#7a5238',.16,.3,12000,3),.6),roughness:.5}),black:s({color:'#0b0a0c',roughness:.12}),
    lit:new T.MeshStandardMaterial({color:'#fff',emissive:'#ffe2b8',emissiveIntensity:2}),flame:new T.MeshStandardMaterial({color:'#ff9440',emissive:'#ff7a22',emissiveIntensity:3}),
    water:s({color:'#4f9ea3',transparent:true,opacity:.5,roughness:.06,metalness:.1,normalMap:normalMap(),normalScale:new T.Vector2(.5,.5),emissive:'#1d8fa0',emissiveIntensity:.1})};
  M.books=['#2f4a41','#d8cfc2','#4a4f55','#b08d5e','#8d7a5c','#2d2c2a','#c9beb0'].map(c=>s({color:c}));
  const [a,b]=cityTex();M.city=s({map:a,emissiveMap:b,emissive:'#fff',emissiveIntensity:.2,roughness:.6});
  for(const[k,d,q]of[['wall','side',.07],['floor','up',.07],['tile','up',.07],['oak','up',.07],['ceil','down',.12],['deck','up',.14],['soffit','down',.14]])M[k].userData.lm=[d,q];
  for(const k of['floor','tile','oak'])M[k].userData.floor=1;M.water.userData.water=1;M.grass.userData.grass=1;
  return M}

/* ── geometry bag: everything static merges per material ── */
function Bag(){
  const map=new Map(),stack=[new T.Matrix4()];
  const bag={cols:[],
    add(g,m,x=0,y=0,z=0,ry=0,rx=0,rz=0,keep=false){
      const isBox=g.type==='BoxGeometry';g=g.index?g.toNonIndexed():g.clone();
      const M=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z).premultiply(stack.at(-1));
      g.applyMatrix4(M);
      {const n=g.attributes.position.count,a=new Float32Array(n*3).fill(-1),k=m.userData.lm;if(k&&isBox){const p=g.attributes.position,q=g.attributes.normal,v=i=>[p.getX(i),p.getY(i),p.getZ(i)],sub=(a,b)=>a.map((x,i)=>x-b[i]),len=a=>Math.hypot(...a);
        for(let f=0;f<6;f++){const i=f*6,ny=q.getY(i);if(k[0]==='up'?ny<.9:k[0]==='down'?ny>-.9:Math.abs(ny)>.1)continue;const o=v(i+1),u=sub(v(i+4),o),w=sub(v(i),o),lu=len(u),lw=len(w);if(Math.min(lu,lw)<.3||lu*lw<.25)continue;
          const c=S.charts.push({o,u,v:w,n:[q.getX(i),ny,q.getZ(i)],w:Math.max(2,Math.ceil(lu/k[1])+1),h:Math.max(2,Math.ceil(lw/k[1])+1)})-1;[[0,1],[0,0],[1,1],[0,0],[1,0],[1,1]].forEach(([x,y],j)=>a.set([c,x,y],(i+j)*3))}}
        g.setAttribute('lm',new T.BufferAttribute(a,3))}
      if(!keep){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i+=3){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));for(let j=i;j<i+3;j++){const X=p.getX(j),Y=p.getY(j),Z=p.getZ(j);u[j*2]=b>=a&&b>=c?X:a>=c?Z:X;u[j*2+1]=b>=a&&b>=c?Z:Y}}g.setAttribute('uv',new T.BufferAttribute(u,2))}
      if(!map.has(m))map.set(m,[]);map.get(m).push(g)},
    b(w,h,d,m,x=0,y=0,z=0,ry=0){bag.add(new T.BoxGeometry(w,h,d),m,x,y+h/2,z,ry)},
    r(w,h,d,m,x=0,y=0,z=0,r=.06,ry=0,rx=0){const k=Math.min(r,h/2-.002),s=new T.Shape(),W=w/2-k,D=d/2-k,q=Math.min(r*1.2,W,D);s.moveTo(-W+q,-D);s.lineTo(W-q,-D);s.quadraticCurveTo(W,-D,W,-D+q);s.lineTo(W,D-q);s.quadraticCurveTo(W,D,W-q,D);s.lineTo(-W+q,D);s.quadraticCurveTo(-W,D,-W,D-q);s.lineTo(-W,-D+q);s.quadraticCurveTo(-W,-D,-W+q,-D);
      const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,h-2*k),bevelThickness:k,bevelSize:k,bevelSegments:4,curveSegments:5});g.rotateX(-Math.PI/2);g.translate(0,k,0);bag.add(g,m,x,y,z,ry,rx)},
    c(r1,r2,h,m,x=0,y=0,z=0,n=28){bag.add(new T.CylinderGeometry(r1,r2,h,n),m,x,y+h/2,z)},
    at(x,z,deg,f){stack.push(new T.Matrix4().makeRotationY(deg*RAD).setPosition(x,0,z).premultiply(stack.at(-1)));f();stack.pop()},
    col(w,d,x=0,z=0){const a=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>new T.Vector3(x+i*w/2,0,z+j*d/2).applyMatrix4(stack.at(-1)));bag.cols.push([Math.min(...a.map(v=>v.x)),Math.min(...a.map(v=>v.z)),Math.max(...a.map(v=>v.x)),Math.max(...a.map(v=>v.z))])},
    sh(){},
    done(){const G=new T.Group();for(const[m,gs]of map){let n=0;gs.forEach(g=>n+=g.attributes.position.count);const o=new T.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2],['lm',3]]){const a=new Float32Array(n*s);let i=0;for(const g of gs){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}if(k==='lm'){const b=new Float32Array(n*2);for(let j=0;j<n;j++){const c=a[j*3]<0?null:S.charts[a[j*3]];b[j*2]=c?(c.x+.5+a[j*3+1]*(c.w-1))/1024:-1;b[j*2+1]=c?(c.y+.5+a[j*3+2]*(c.h-1))/S.lmH:-1}o.setAttribute('lm',new T.BufferAttribute(b,2))}else o.setAttribute(k,new T.BufferAttribute(a,s))}
      const me=new T.Mesh(o,m);const soft=m.transparent;me.castShadow=!soft&&m!==mats.lit&&m!==mats.grass;me.receiveShadow=!soft||m===mats.water;if(m===mats.water)me.renderOrder=1;if(m===mats.glass)me.renderOrder=2;G.add(me)}return G}};
  return bag}
function pack(){let x=0,y=0,row=0;[...S.charts].sort((a,b)=>b.h-a.h).forEach(c=>{if(x+c.w+1>1024){x=0;y+=row+1;row=0}c.x=x;c.y=y;x+=c.w+1;row=Math.max(row,c.h)});S.lmH=Math.ceil((y+row)/4)*4}
// lamps that really light the rooms in the bake: position, candela, colour, 1 = shines down
const WARM='#ffd9ae';function glow(b,x,y,z,i,c=WARM,k=0){const v=new T.Vector3(x,y,z).applyMatrix4(b.cur()),q=new T.Color(c);S.glow.push([v.x,v.y,v.z,q.r*i,q.g*i,q.b*i,k])}

/* ── furniture ────────────────────────────── */
const F={
  sofa(b,t,o){const w=o.w,m=o.o?mats.linen:mats.soft;b.r(w,.2,.98,o.o?mats.wood:m,0,.1,0,.04);const n=Math.round(w/1),cw=(w-.44)/n;for(let i=0;i<n;i++){const x=-w/2+.22+cw*(i+.5);b.r(cw-.02,.2,.8,m,x,.3,-.08,.07);b.r(cw-.04,.46,.2,m,x,.42,.3,.09,0,.16)}b.r(w,.5,.2,m,0,.12,.42,.07);for(const s of[-1,1])b.r(.22,.46,.98,m,s*(w/2-.11),.12,0,.08);b.r(.44,.4,.15,mats.accent,-w/2+.5,.5,.12,.07,.2,.3);b.r(.4,.36,.14,mats.linen,w/2-.5,.5,.12,.07,-.25,.3);b.col(w,1);b.sh(w,1)},
  arm(b,t,o){const m=o.a?mats.accent:mats.leather;b.r(.8,.2,.76,m,0,.26,0,.08);b.r(.8,.56,.18,m,0,.3,.34,.08,0,.14);for(const s of[-1,1])b.r(.14,.34,.72,m,s*.37,.28,0,.06);for(const x of[-.3,.3])for(const z of[-.28,.3])b.c(.014,.01,.27,mats.metal,x,0,z,8);b.col(.85,.85);b.sh(.8,.8)},
  ctable(b,t,o){const h=o.h||.36,r=o.r;b.c(r,r,.045,mats.marb,0,h,0,48);b.c(r*.4,r*.52,h,mats.metal,0,0,0,40);if(r>.5){b.r(.3,.04,.22,mats.books[0],-.15,h+.045,.05,.01,.3);b.r(.26,.035,.2,mats.books[1],-.15,h+.085,.05,.01,.1);vase(b,.2,h+.045,-.1,.7)}b.col(r*1.7,r*1.7);b.sh(r*1.8,r*1.8)},
  dtable(b,t,o){b.r(o.w,.06,o.d,mats.wood,0,.71,0,.025);for(const s of[-1,1])b.r(o.w*.55,.71,.12,mats.wood,0,0,s*o.d*.32,.03);const g=o.d/o.n;for(let i=0;i<o.n;i++)for(const s of[-1,1])t(()=>chair(b),s*(o.w/2+.22),-o.d/2+g*(i+.5),s>0?90:-90);for(let i=0;i<o.n;i++)for(const s of[-1,1]){b.c(.13,.12,.012,mats.white,s*(o.w/2-.2),.77,-o.d/2+g*(i+.5));}vase(b,0,.77,0,1);b.col(o.w+.9,o.d);b.sh(o.w+.8,o.d)},
  chair(b){chair(b);b.col(.5,.5);b.sh(.5,.5)},
  stool(b){stool(b)},
  island(b,t,o){const w=o.w;b.b(w-.1,.86,.86,mats.wood,0,.06,.06);b.b(w-.2,.06,.8,mats.dark,0,0,.06);b.r(w,.06,1.15,mats.marb,0,.91,0,.012);for(const s of[-1,1])b.b(.06,.91,1.15,mats.marb,s*(w/2-.03),0,0);b.b(.6,.012,.4,mats.dark,w*.2,.966,.2);b.c(.014,.014,.36,mats.metal,w*.2,.97,.45,10);b.b(.02,.02,.2,mats.metal,w*.2,1.32,.36);const n=Math.max(3,w|0);for(let i=0;i<n;i++)t(()=>stool(b),-w/2+w/n*(i+.5),-.78,180);bowl(b,-w*.22,.97,0);b.col(w,1.5,0,-.15);b.sh(w,1.2)},
  kwall(b,t,o){const w=o.w,T3=Math.min(1.8,w*.3);b.b(T3,2.6,.64,mats.wood,-w/2+T3/2,0,-.32);b.b(T3*.46,.58,.02,mats.black,-w/2+T3/2,1.25,-.65);b.b(T3*.46,.4,.02,mats.black,-w/2+T3/2,1.88,-.65);const l=w-T3,x=T3/2;b.b(l,.86,.6,mats.white,x,.05,-.3);b.b(l,.05,.66,mats.marb,x,.91,-.33);b.b(l,.62,.02,mats.marb,x,.96,-.01);b.b(l,.86,.34,mats.wood,x,1.6,-.17);b.b(l,.02,.03,mats.lit,x,1.585,-.2);for(let i=0;i<4;i++)glow(b,x-l/2+l/4*(i+.5),1.55,-.2,.5);const n=Math.round(l/.6);for(let i=1;i<n;i++){b.b(.006,.82,.005,mats.dark,x-l/2+l/n*i,.07,-.602);b.b(.006,.82,.005,mats.dark,x-l/2+l/n*i,1.62,-.342)}b.b(.8,.012,.5,mats.black,x,.962,-.32);vase(b,x+l*.35,.96,-.25,.7);b.col(w,.7,0,-.33);b.sh(w,.7,0,-.33)},
  bed(b,t,o){const w=o.w;b.r(w+.1,.26,2.1,mats.wood,0,.06,-1.05,.03);b.r(w,.24,2.02,mats.linen,0,.32,-1.04,.08);b.r(w+.06,.12,1.4,mats.soft,0,.5,-1.36,.05);b.r(w+.04,.1,.5,mats.accent,0,.55,-1.75,.045);b.r(w+.5,1.15,.12,mats.soft,0,.1,.06,.05);for(const s of[-1,1]){b.r(w*.42,.34,.16,mats.linen,s*w*.24,.56,-.2,.07,0,.4);b.r(w*.36,.3,.14,mats.accent,s*w*.24,.56,-.4,.06,0,.5);const x=s*(w/2+.42);b.r(.5,.42,.42,mats.wood,x,.08,-.16,.02);b.c(.02,.06,.26,mats.metal,x,.5,-.16,12);b.c(.1,.15,.2,mats.lit,x,.76,-.16,24);glow(b,x,.86,-.16,1.6)}b.col(w+1.3,2.2,0,-1);b.sh(w+.2,2.1,0,-1.05)},
  bench(b){b.r(1.5,.12,.42,mats.leather,0,.36,0,.05);for(const s of[-1,1])b.b(.04,.36,.36,mats.metal,s*.62,0,0);b.col(1.5,.45);b.sh(1.5,.45)},
  wardrobe(b,t,o){const n=Math.round(o.w/.6);b.b(o.w,2.7,.6,mats.wood,0,0,-.3);for(let i=0;i<n;i++){const x=-o.w/2+o.w/n*(i+.5);b.b(o.w/n-.012,2.6,.02,mats.wood,x,.05,-.61);b.b(.014,.9,.02,mats.metal,x+o.w/n*.38,.95,-.63)}b.col(o.w,.64,0,-.3);b.sh(o.w,.6,0,-.3)},
  bath(b){const g=new T.SphereGeometry(1,40,20,0,6.2832,Math.PI*.5,Math.PI*.5);g.scale(.86,.56,.4);b.add(g,mats.white,0,.6,0);const i=new T.SphereGeometry(1,40,20,0,6.2832,Math.PI*.5,Math.PI*.5);i.scale(.8,.46,.35);const ix=i.toNonIndexed(),p=ix.attributes.position.array;for(let k=0;k<p.length;k+=9)for(let j=0;j<3;j++)[p[k+j],p[k+6+j]]=[p[k+6+j],p[k+j]];ix.computeVertexNormals();b.add(ix,mats.white,0,.6,0);const ring=new T.RingGeometry(.93,1,48);ring.rotateX(-Math.PI/2);ring.scale(.86,1,.4);b.add(ring,mats.white,0,.602,0);const wa=new T.CircleGeometry(1,40);wa.rotateX(-Math.PI/2);wa.scale(.74,1,.31);b.add(wa,mats.water,0,.45,0);b.c(.015,.015,1,mats.metal,.95,0,0,10);b.b(.22,.02,.02,mats.metal,.85,.98,0);b.b(.5,.08,.3,mats.wood,-.1,.05,-.62);b.col(1.8,.9);b.sh(1.5,.6)},
  vanity(b,t,o){const w=o.w;b.b(w,.42,.5,mats.wood,0,.42,-.25);b.b(w+.02,.05,.54,mats.marb,0,.84,-.26);for(const s of[-1,1]){b.c(.21,.16,.12,mats.white,s*w*.25,.89,-.28,32);b.c(.012,.012,.28,mats.metal,s*w*.25,.89,-.06,10);b.c(.42,.42,.02,mats.metal,0,0,0,3)}b.b(w,1,.02,mats.mirror,0,1.2,-.02);b.b(w+.04,.02,.05,mats.lit,0,2.21,-.03);for(const s of[-1,1])glow(b,s*w*.3,2.2,-.12,1.4);b.col(w,.6,0,-.28);b.sh(w,.5,0,-.25)},
  shower(b){b.b(1.2,.04,1.3,mats.dark,0,0,0);b.b(.012,2.2,1.3,mats.glass,.6,.04,0);b.b(.02,2.2,.02,mats.metal,.6,.04,-.65);b.c(.16,.16,.02,mats.metal,0,2.3,0);b.b(.02,.02,.5,mats.metal,0,2.34,.28);b.col(1.2,1.3)},
  rug(b,t,o){const m=new T.MeshStandardMaterial({...bump(noise(o.c,.2,.5,16000,3),2),roughness:1});m.userData.lm=['up',.06];m.userData.c=o.c;b.b(o.w,.022,o.d,m);b.b(o.w-.3,.004,.03,mats.linen,0,.022,o.d/2-.15);b.b(o.w-.3,.004,.03,mats.linen,0,.022,-o.d/2+.15)},
  art(b,t,o){if(!o.w)return;const y=o.y||1.7,ph=o.s%2===0,m=new T.MeshStandardMaterial({roughness:.7});b.b(o.w+.08,o.h+.08,.04,mats.dark,0,y-o.h/2-.04,-.02);
    if(ph){const k=Math.min(o.w,o.h)*.13,w=o.w-k*2,h=o.h-k*2,w0=new T.MeshStandardMaterial({color:'#f3f0ea',roughness:.9});b.add(new T.PlaneGeometry(o.w,o.h),w0,0,y,-.043,Math.PI);b.add(new T.PlaneGeometry(w,h),m,0,y,-.046,Math.PI,0,0,true);m.color.set('#8a8a86');if(typeof Image!=='undefined')new T.TextureLoader().load('img/'+PHOTOS[(o.s/2|0)%4]+'.jpg',x=>{x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;const a=x.image.width/x.image.height/(w/h);a>1?(x.repeat.x=1/a,x.offset.x=(1-1/a)/2):(x.repeat.y=a,x.offset.y=(1-a)/2);m.map=x;m.color.set('#fff');m.needsUpdate=true})}
    else{m.map=art(o.s);b.add(new T.PlaneGeometry(o.w,o.h),m,0,y,-.045,Math.PI,0,0,true)}
    b.b(.5,.03,.05,mats.metal,0,y+o.h/2+.12,-.12);glow(b,0,y+o.h/2+.09,-.2,.7,WARM,1)},
  plant(b,t,o){b.c(.24,.17,.42,mats.white,0,0,0);const h=o.h;for(let i=0;i<5;i++){const a=i*1.3;b.add(new T.CylinderGeometry(.012,.018,h*.6,6),mats.wood,Math.cos(a)*.05,.4+h*.28,Math.sin(a)*.05,0,Math.sin(a)*.12,-Math.cos(a)*.12)}const p=new T.Vector3();for(let i=0;i<240;i++){const a=rnd()*6.28,r=rnd()**.6*h*.25,y=.5+h*rr(.3,.95);leaf(b,Math.cos(a)*r,y,Math.sin(a)*r,h*.065,0)}b.col(.5,.5);b.sh(.5,.5)},
  lamp(b){b.c(.16,.16,.02,mats.metal);b.c(.012,.012,1.5,mats.metal,0,0,0,10);b.c(.16,.22,.3,mats.lit,0,1.45,0);glow(b,0,1.6,0,4);b.col(.3,.3);b.sh(.3,.3)},
  pend(b,t,o,H){const B=b.top;for(let i=0;i<o.n;i++){let x=0,z=0,y=H-1.15;if(o.ring){const a=i/o.n*6.283,r=o.ring===1?.4:o.ring*.6;x=Math.cos(a)*r;z=Math.sin(a)*r;y+=Math.sin(i*2.4)*.22}else z=(i-(o.n-1)/2)*o.dz;if(o.s&&!o.ring){y=1.75;B.c(.02,.17,.24,mats.metal,x,y,z);B.c(.15,.15,.01,mats.lit,x,y-.006,z);glow(b,x,y-.03,z,o.k||3.4,WARM,1)}else{B.add(new T.SphereGeometry(.1,20,14),mats.lit,x,y,z);glow(b,x,y,z,9/Math.max(3,o.n))}B.c(.004,.004,H-y,mats.dark,x,y,z,5)}},
  fire(b,t,o){b.b(o.w,.12,.5,mats.dark,0,.28,-.2);b.b(o.w-.3,.62,.06,mats.black,0,.4,-.02);b.b(o.w-.3,.03,.3,mats.black,0,1.02,-.15);for(let i=0;i<26;i++)b.add(new T.ConeGeometry(.035,rr(.12,.32),6),mats.flame,rr(-o.w/2+.3,o.w/2-.3),.5,-.17+rr(-.04,.04));for(const k of[-.3,0,.3])glow(b,o.w*k,.62,-.5,2.2,'#ff8a3c');b.col(o.w,.5,0,-.2)},
  clad(b,t,o,H){b.b(o.w,H-.02,.12,mats.stone,0,.01,0)},
  clad2(b,t,o,H){const n=Math.round(o.w/.12);b.b(o.w,H-.1,.02,mats.dark,0,0,-.01);for(let i=0;i<n;i++)b.b(.075,H-.1,.04,mats.wood,-o.w/2+o.w/n*(i+.5),0,-.03)},
  shelf(b,t,o){const n=Math.round(o.w/.9),r=6,cw=o.w/n,rh=o.h/r;b.b(o.w,o.h,.03,mats.wood,0,0,-.015);for(let i=0;i<=n;i++)b.b(.035,o.h,.34,mats.wood,-o.w/2+cw*i,0,-.17);for(let j=0;j<=r;j++)b.b(o.w,.035,.34,mats.wood,0,j*rh-(j==r?.035:0),-.17);for(let i=0;i<n;i++)for(let j=0;j<r;j++){let x=-o.w/2+cw*i+.05;const e=x+cw-.12;if(rnd()<.16){vase(b,x+cw*.4,j*rh+.035,-.18,.45);continue}const stop=e-(rnd()<.4?cw*.35:0);while(x<stop){const w=rr(.022,.05);b.b(w-.003,rh*rr(.55,.8),.2,mats.books[rnd()*7|0],x+w/2,j*rh+.035,-.17);x+=w}}b.col(o.w,.36,0,-.17);b.sh(o.w,.4,0,-.17)},
  desk(b){b.r(1.8,.05,.85,mats.wood,0,.72,0,.02);for(const s of[-1,1])b.b(.05,.72,.7,mats.metal,s*.8,0,0);b.b(.62,.4,.02,mats.black,0,.84,-.22);b.b(.2,.07,.15,mats.dark,0,.77,-.22);b.r(.3,.03,.2,mats.books[4],-.6,.77,.1,.01,.2);b.c(.07,.11,.14,mats.lit,.68,1.1,-.2);glow(b,.68,1.17,-.2,1.2);b.c(.01,.04,.33,mats.metal,.68,.77,-.2,10);b.col(1.8,.9);b.sh(1.8,.9)},
  console(b,t,o){b.r(o.w,.05,.38,mats.marb,0,.8,-.2,.015);for(const s of[-1,1])b.b(.05,.8,.34,mats.metal,s*(o.w/2-.1),0,-.2);vase(b,-o.w*.3,.85,-.2,1);b.c(.02,.07,.26,mats.metal,o.w*.3,.85,-.2);b.c(.11,.16,.22,mats.lit,o.w*.3,1.1,-.2);glow(b,o.w*.3,1.2,-.2,1.8);b.col(o.w,.42,0,-.2);b.sh(o.w,.4,0,-.2)},
  curtain(b,t,o,H){const g=new T.PlaneGeometry(o.w,H-.15,40,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/o.w*38)*.045);g.computeVertexNormals();b.add(g,mats.linen,0,(H-.15)/2+.03,0);const k=g.clone();k.rotateY(Math.PI);b.add(k,mats.linen,0,(H-.15)/2+.03,-.01)},
  tv(b,t,o){b.b(o.w,o.w*.57,.04,mats.black,0,1.05,-.04);b.b(o.w+.5,.34,.42,mats.wood,0,.22,-.22);b.col(o.w+.5,.45,0,-.2)},
  piano(b){const s=new T.Shape();s.moveTo(-.75,0);s.lineTo(.75,0);s.lineTo(.75,.5);s.bezierCurveTo(.72,1.2,.2,1.1,.12,1.6);s.bezierCurveTo(.05,2,-.7,2.05,-.75,1.5);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.28,bevelEnabled:false,curveSegments:20});g.rotateX(-Math.PI/2);b.add(g,mats.black,0,.68,.9);const l=new T.ExtrudeGeometry(s,{depth:.025,bevelEnabled:false,curveSegments:20});l.rotateX(-Math.PI/2);l.translate(.75,0,0);b.add(l,mats.black,-.75,.97,.9,0,0,.62);b.b(1.4,.03,.2,mats.white,0,.74,1);b.b(1.5,.1,.3,mats.black,0,.64,1.02);for(const[x,z]of[[-.6,.7],[.6,.7],[-.35,-.7]])b.c(.05,.03,.68,mats.black,x,0,z,12);b.r(.8,.1,.36,mats.leather,0,.4,1.5,.04);for(const x of[-.3,.3])b.b(.05,.4,.3,mats.black,x,0,1.5);b.col(1.5,2.4,0,.2);b.sh(1.4,2,0,0)},
  wine(b,t,o){const c=o.w/.14|0;b.b(o.w,2.7,.03,mats.dark,0,0,-.015);b.b(o.w,.02,.05,mats.lit,0,2.7,-.04);b.b(o.w,.02,.05,mats.lit,0,.08,-.04);for(let i=0;i<5;i++)glow(b,-o.w/2+o.w/5*(i+.5),2.66,-.24,.8);for(let j=0;j<16;j++){b.b(o.w,.008,.02,mats.metal,0,.2+j*.155,-.14);for(let i=0;i<c;i++)if(rnd()<.86)b.add(new T.CylinderGeometry(.036,.036,.22,10),rnd()<.5?mats.black:mats.books[0],-o.w/2+.1+i*.14,.245+j*.155,-.15,0,Math.PI/2)}b.col(o.w,.35,0,-.15)},
  plinth(b){b.b(.42,1,.42,mats.white);const k=new T.TorusKnotGeometry(.14,.045,90,12,2,3);b.add(k,mats.metal,0,1.24,0);b.col(.45,.45);b.sh(.42,.42)},
  lift(b){b.b(1.6,2.4,.04,mats.steel,0,0,-.02);b.b(.012,2.4,.02,mats.dark,0,0,-.05);b.b(1.8,.1,.08,mats.metal,0,2.4,-.04);for(const s of[-1,1])b.b(.1,2.5,.08,mats.metal,s*.85,0,-.04);b.b(.08,.16,.02,mats.lit,1.1,1.15,-.03)},
  lounger(b){b.r(.7,.08,1.4,mats.linen,0,.3,-.3,.03);b.r(.7,.08,.75,mats.linen,0,.3,.68,.03,0,-.55);b.b(.72,.05,2,mats.wood,0,.24,0);for(const x of[-.3,.3])for(const z of[-.85,.8])b.b(.05,.24,.05,mats.wood,x,0,z);b.col(.75,2);b.sh(.7,2)},
  parasol(b){b.c(.025,.025,2.6,mats.metal,0,0,0,10);b.add(new T.ConeGeometry(1.6,.5,8),mats.linen,0,2.6,0);b.c(.28,.3,.08,mats.conc);b.col(.3,.3)},
  planter(b,t,o){b.b(o.w,.5,.6,mats.conc);for(let i=0;i<o.w*46;i++)leaf(b,rr(-o.w/2,o.w/2),.5+rr(0,.45),rr(-.26,.26),.13,0);b.col(o.w,.6);b.sh(o.w,.6)},
  firebowl(b){b.c(.55,.3,.36,mats.conc,0,0,0,32);for(let i=0;i<18;i++){const a=rnd()*6.28,r=rnd()*.3;b.add(new T.ConeGeometry(.05,rr(.18,.42),6),mats.flame,Math.cos(a)*r,.46,Math.sin(a)*r)}glow(b,0,.75,0,9,'#ff8a3c');b.col(1.1,1.1);b.sh(1,1)}
};
function chair(b){b.r(.46,.07,.46,mats.soft,0,.42,0,.03);b.r(.46,.42,.06,mats.soft,0,.5,.21,.03,0,.1);for(const x of[-.18,.18])for(const z of[-.18,.18])b.c(.014,.01,.43,mats.dark,x,0,z,8)}
function stool(b){b.r(.4,.07,.38,mats.leather,0,.64,0,.03);b.r(.4,.2,.05,mats.leather,0,.72,.17,.02);for(const x of[-.15,.15])for(const z of[-.14,.14])b.c(.012,.012,.65,mats.metal,x,0,z,8);b.b(.3,.015,.015,mats.metal,0,.24,-.14)}
function vase(b,x,y,z,k){const g=new T.LatheGeometry([[0,0],[.07,0],[.1,.09],[.07,.2],[.035,.27],[.045,.3]].map(p=>new T.Vector2(p[0]*k,p[1]*k)),20);b.add(g,mats.white,x,y,z);if(k>.6)for(let i=0;i<16;i++)leaf(b,x+rr(-.13,.13)*k,y+rr(.36,.66)*k,z+rr(-.13,.13)*k,.06*k,1)}
function bowl(b,x,y,z){b.c(.2,.09,.09,mats.white,x,y,z);for(let i=0;i<7;i++)b.add(new T.SphereGeometry(.045,12,10),mats.books[3],x+rr(-.1,.1),y+.1,z+rr(-.1,.1))}
function leaf(b,x,y,z,s,k){const v=new T.Vector3(x,y,z).applyMatrix4(b.cur());S.leaves.push([v.x,v.y,v.z,s,k])}

/* ── house assembly ───────────────────────── */
function build(id){
  P=PLANS[id];P.id=id;seed=id.length*97+11;mats=makeMats(P.look);seed=id.length*97+11;
  S={leaves:[],charts:[],glow:[],scene:new T.Scene()};const H=P.H,b=Bag(),top=Bag(),th=.2;
  // furniture needs its own transform inside the bag, so track the stack for leaves and pendants
  let cur=new T.Matrix4();b.cur=()=>cur;b.top=top;
  const at0=b.at;const place=(f,x,z,deg=0)=>{const prev=cur;cur=new T.Matrix4().makeRotationY(deg*RAD).setPosition(x,0,z).premultiply(prev);at0(x,z,deg,()=>top.at(x,z,deg,f));cur=prev};
  const flat=(x,z,w,d,y,m,bag=b)=>bag.b(w,.04,d,m,x+w/2,y-.04,z+d/2);
  const ring=(o,h,y,m)=>{const[x,z,w,d]=o,[a,c,e,f]=h;[[x,z,w,c-z],[x,c+f,w,z+d-c-f],[x,c,a-x,f],[a+e,c,x+w-a-e,f]].forEach(r=>r[2]>0&&r[3]>0&&flat(r[0],r[1],r[2],r[3],y,m))};
  // floors and ceilings
  const[x0,z0,x1,z1]=P.box;
  for(const[,x,z,w,d,m]of P.rooms){flat(x,z,w,d,.005,mats[m||'floor']);flat(x,z,w,d,H+.04,mats.ceil,top);
    const nx=Math.max(1,Math.round(w/2.2)),nz=Math.max(1,Math.round(d/2.4));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const px=x+w/nx*(i+.5),pz=z+d/nz*(j+.5);top.c(.055,.055,.012,mats.lit,px,H-.012,pz,18);top.c(.075,.075,.008,mats.white,px,H-.008,pz,18);glow(b,px,H-.03,pz,5,WARM,1)}}
  const[a0,c0,a1,c1]=P.roof;flat(a0,c0,a1-a0,c1-c0,H+.42,mats.fascia,top);top.b(a1-a0,.3,c1-c0,mats.fascia,(a0+a1)/2,H+.09,(c0+c1)/2);
  // soffit around the edge
  [[a0,c0,a1-a0,z0-c0],[a0,z1,a1-a0,c1-z1],[a0,z0,x0-a0,z1-z0],[x1,z0,a1-x1,z1-z0]].forEach(r=>flat(r[0],r[1],r[2],r[3],H+.09,P.look.concrete?mats.conc:mats.soffit,top));
  // walls
  for(const[X1,Z1,X2,Z2,ops]of P.walls){const len=Math.hypot(X2-X1,Z2-Z1),vert=X1===X2,ext=(vert?(X1===x0||X1===x1):(Z1===z0||Z1===z1));
    const seg=(s,e,y,h,m,t=th)=>{if(e-s<.01||h<.01)return;const c=(s+e)/2,w=e-s;vert?b.b(t,h,w,m,X1,y,Z1+c):b.b(w,h,t,m,X1+c,y,Z1)};
    const colr=(s,e)=>b.cols.push(vert?[X1-th/2,Z1+s,X1+th/2,Z1+e]:[X1+s,Z1-th/2,X1+e,Z1+th/2]);
    const skin=ext&&(!vert&&Z1===z1?P.look.front:P.look.sides),out=(vert?X1===x0:Z1===z0)?-1:1,clad=(s,e,y,h)=>{if(!skin||e-s<.01)return;const put=(c,w,t,m,q)=>vert?b.b(t,h,w,m,X1+out*q,y,Z1+c):b.b(w,h,t,m,X1+c,y,Z1+out*q);
      if(skin==='batten'){put((s+e)/2,e-s,.01,mats.dark,.106);const n=Math.max(1,Math.round((e-s)/.13));for(let i=0;i<n;i++)put(s+(e-s)/n*(i+.5),.09,.03,mats.soffit,.125)}else put((s+e)/2,e-s,.03,mats[skin],.115)};
    let p=0;const e0=vert?-th/2:-th/2,solid=(s,e)=>{const s2=s===0?s+e0*(ext?1:0):s,e2=e===len?e+(ext?th/2:0):e;seg(s2,e2,0,H,mats.wall);clad(s2,e2,0,H);seg(s2,e2,0,.1,mats.skirt,th+.03);colr(s,e)};
    for(const[s,w,t]of ops){solid(p,s);p=s+w;const sill=t==='win'?.55:0,head=t==='door'?2.55:t==='win'?H-.5:H-.22;
      seg(s,p,head,H-head,mats.wall);clad(s,p,head,H-head);if(sill){seg(s,p,0,sill,mats.wall);clad(s,p,0,sill);seg(s,p,sill,.03,mats.marb,th+.12)}
      if(t==='door'){for(const q of[s,p-.05])seg(q,q+.05,0,head,mats.wood,th+.05);seg(s,p,head-.05,.05,mats.wood,th+.05);continue}
      const n=Math.max(1,Math.round(w/1.5)),pw=w/n;seg(s,p,head-.06,.06,mats.frame,.09);seg(s,p,sill,.05,mats.frame,.09);
      const gap=t==='slide'?[Math.floor(n/2)-(n>3?1:0),Math.floor(n/2)+1]:[9e9,9e9];
      if(n<3&&t==='slide'){gap[0]=n-1;gap[1]=n}
      for(let i=0;i<n;i++){const a=s+pw*i;if(i>=gap[0]&&i<gap[1]){continue}seg(a+.02,a+pw-.02,sill+.04,head-sill-.1,mats.glass,.02);if(i+1===gap[0]||i===gap[1])seg(a+.02,a+pw-.02,sill+.04,head-sill-.1,mats.glass,.07);colr(a,a+pw)}
      for(let i=0;i<=n;i++){if(i>gap[0]&&i<gap[1])continue;const q=s+pw*i;seg(Math.max(s,q-.025),Math.min(p,q+.025),sill,head-sill,mats.frame,.09)}}
    solid(p,len)}
  // outside
  const pool=P.pool,[px,pz,pw,pd]=pool;ring(P.deck,pool,-.005,mats.deck);
  if(!P.up){const g=P.garden,d=P.deck,L=[g[0],g[1],g[2],g[3]];
    ring([g[0],g[1],g[2],d[1]+d[3]-g[1]],[d[0],d[1],d[2],d[3]],-.04,mats.grass);
    const zz=d[1]+d[3];flat(g[0],zz,x0-g[0]-.6,g[1]+g[3]-zz,-.04,mats.grass);flat(x0-.6,z0,x1-x0+1.2,z1-z0+.6,-.04,mats.deck);const gx=P.box[2]+.6;
    if(P.nodes[0][4]===0){flat(x0-.6,z1+.6,8,g[1]+g[3]-z1-.6,-.04,mats.grass);flat(x0+7.4,z1+.6,5,g[1]+g[3]-z1-.6,-.03,mats.drive);flat(x0+12.4,z1+.6,g[0]+g[2]-x0-12.4,g[1]+g[3]-z1-.6,-.04,mats.grass);flat(gx,zz,g[0]+g[2]-gx,z1+.6-zz,-.04,mats.grass)}
    else{flat(x0-.6,z1+.6,x1-x0+1.2,g[1]+g[3]-z1-.6,-.04,mats.grass);flat(gx,zz,g[0]+g[2]-gx,8-zz,-.04,mats.grass);flat(gx,8,g[0]+g[2]-gx,3.4,-.03,mats.drive);flat(gx,11.4,g[0]+g[2]-gx,g[1]+g[3]-11.4,-.04,mats.grass)}
    const wl=(w,d,x,z)=>{b.b(w,P.hedge?2.6:2.2,d,P.hedge?mats.hedge:mats.stone,x,0,z);b.col(w,d,x,z)};const ex=g[0]+g[2],ez=g[1]+g[3];wl(g[2],.5,g[0]+g[2]/2,g[1]);wl(g[2],.5,g[0]+g[2]/2,ez);wl(.5,g[3],g[0],g[1]+g[3]/2);wl(.5,g[3],ex,g[1]+g[3]/2);
    flat(-300,-300,600,600,-1.9,mats.grass)}
  // pool
  b.b(pw,.05,pd,mats.basin,px+pw/2,-1.4,pz+pd/2);for(const s of[0,1]){b.b(pw,1.36,.1,mats.basin,px+pw/2,-1.4,pz+s*pd+(s?.05:-.05));b.b(.1,1.36,pd,mats.basin,px+s*pw+(s?.05:-.05),-1.4,pz+pd/2)}
  {const g=new T.PlaneGeometry(pw,pd);g.rotateX(-Math.PI/2);b.add(g,mats.water,px+pw/2,-.1,pz+pd/2)}
  [[pw+.5,.25,px+pw/2,pz-.125],[pw+.5,.25,px+pw/2,pz+pd+.125],[.25,pd,px-.125,pz+pd/2],[.25,pd,px+pw+.125,pz+pd/2]].forEach(r=>b.b(r[0],.05,r[1],mats.white,r[2],-.02,r[3]));b.col(pw,pd,px+pw/2,pz+pd/2);
  // posts
  for(const[x,z,v]of P.posts||[]){if(v){for(const s of[-1,1])b.add(new T.CylinderGeometry(.05,.05,H+.1,12),mats.frame,x+s*.45,H/2,z,0,0,-s*.25)}else b.b(.22,H,.22,P.look.stone?mats.stone:mats.fascia,x,0,z);b.col(.3,.3,x,z)}
  if(P.up){const[dx,dz,dw,dd]=P.deck;// balustrade, concrete portal, tower below
    for(const[w,d,x,z]of[[dw,.02,dx+dw/2,dz+.08],[.02,dd,dx+.08,dz+dd/2],[.02,dd,dx+dw-.08,dz+dd/2]]){b.b(w,1.1,d,mats.glass,x,0,z);b.b(Math.max(w,.05),.04,Math.max(d,.05),mats.frame,x,1.1,z);b.col(Math.max(w,.2),Math.max(d,.2),x,z)}
    for(const x of[dx+.35,dx+9.4]){b.b(.5,H+.1,.6,mats.conc,x,0,dz+.6);b.col(.5,.6,x,dz+.6)}top.b(9.55,.5,.6,mats.conc,dx+4.88,H+.0,dz+.6);top.b(.5,.5,8,mats.conc,dx+.35,H,dz+4);top.b(.5,.5,8,mats.conc,dx+9.4,H,dz+4);
    b.b(18.8,90,21.4,mats.conc,9,-91.5,2.7);
    flat(-600,-600,1200,1200,-91,mats.drive)}
  for(const[t,x,z,r,o]of[...P.items,...P.out])place(()=>F[t](b,(f,x,z,d)=>place(f,x,z,d),o||{},H),x,z,r);
  // trees
  for(const[x,z,k,s]of P.trees){const h=4.4*s;if(!P.up||1){b.add(new T.CylinderGeometry(.1*s,.2*s,h*.7,9),mats.bark,x,h*.35,z);for(let i=0;i<6;i++){const a=i*1.05;b.add(new T.CylinderGeometry(.04*s,.09*s,h*.5,6),mats.bark,x+Math.cos(a)*.6*s,h*.82,z+Math.sin(a)*.6*s,0,Math.sin(a)*.6,-Math.cos(a)*.6)}b.col(.4*s,.4*s,x,z);for(let c=0;c<15;c++){const a=rnd()*6.28,r=rr(.2,2.1)*s,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r,cy=h+rr(-.2,1.3)*s;for(let i=0;i<230;i++){const u=rnd()*6.28,v=Math.acos(rr(-1,1)),q=.95*s*Math.cbrt(rr(.2,1));S.leaves.push([cx+q*Math.sin(v)*Math.cos(u),cy+q*.62*Math.cos(v),cz+q*Math.sin(v)*Math.sin(u),rr(.07,.12)*Math.sqrt(s),k==='j'?1:2])}}}}
  if(P.veld){const bl=[];for(let i=0;i<150;i++){const x=rr(-13,24),z=rr(-24.5,-15);for(let k=0;k<14;k++)bl.push([x+rr(-.25,.25),z+rr(-.25,.25),rr(.4,.95)])}const g=new T.ConeGeometry(.018,1,3);g.translate(0,.5,0);const im=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:'#b9a267',roughness:1}),bl.length),m=new T.Matrix4();bl.forEach(([x,z,h],i)=>{m.makeRotationFromEuler(new T.Euler(rr(-.4,.4),rnd()*6,rr(-.4,.4)));m.scale(new T.Vector3(1,h,1));m.setPosition(x,-.05,z);im.setMatrixAt(i,m)});S.scene.add(im)}
  // city
  if(P.up||P.far){const n=P.up?260:130;for(let i=0;i<n;i++){const a=P.up?rnd()*6.283:rr(3.5,5.95),r=P.up?rr(60,420)**1:rr(260,560),x=Math.cos(a)*r,z=Math.sin(a)*r,near=r<170,h=P.up?rr(24,near?72:120)*(rnd()<.12?1.35:1):rr(6,r*.09+16);b.b(rr(14,30),h,rr(14,30),mats.city,x,P.up?-91:-9,z,rnd()*.6)}}
  if(P.far)for(let i=0;i<11;i++)b.add(new T.SphereGeometry(1,24,12),mats.hedge,-420+i*85,-22,-560-rr(0,60));
  for(const[x,y,z,i,c]of P.lamps)if(c)glow(b,x,y,z,i*.35,c,2);pack();S.body=b.done();S.top=top.done();S.scene.add(S.body,S.top);S.cols=b.cols;
  // leaves
  {const g=new T.ShapeGeometry(new T.Shape([[0,-.4],[.34,.05],[.36,.45],[0,1.2],[-.36,.45],[-.34,.05]].map(p=>new T.Vector2(...p))));const cs=[['#4a6440','#62794f','#3a5236'],['#9a88c4','#b6a6d8','#8372ae'],['#4d6138','#667647','#3d4f2e']],L=S.leaves,m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9}),im=new T.InstancedMesh(g,m,L.length),M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();L.forEach(([x,y,z,s,k],i)=>{q.setFromEuler(e.set(rnd()*6.3,rnd()*6.3,rnd()*6.3));M.compose(new T.Vector3(x,y,z),q,new T.Vector3(s*.7,s,s));im.setMatrixAt(i,M);im.setColorAt(i,c.set(cs[k][rnd()*3|0]).multiplyScalar(rr(.8,1.15)))});im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;S.scene.add(im)}
  // sky
  S.skyU={a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()},st:{value:0}};
  const sky=new T.Mesh(new T.SphereGeometry(800,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:S.skyU,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform vec3 a,b,c;uniform float st;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 k=mix(c,b,smoothstep(0.,.22,y));k=mix(k,a,smoothstep(.15,.75,y));
    if(d.y>.02){vec2 p=d.xz/(d.y+.12)*1.6;float f=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.)*.08;k=mix(k,c*1.08,smoothstep(.5,.82,f)*smoothstep(.02,.2,d.y)*.7*(1.-st*.8));
    vec2 g=floor(d.xz/(abs(d.y)+.3)*140.);vec3 q=fract(g.xyx*.1031);q+=dot(q,q.yzx+33.33);k+=st*step(.9965,fract((q.x+q.y)*q.z))*fract(q.x*7.+q.z)*.9;}
    gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}`}));S.sky=sky;S.scene.add(sky);
  S.sun=new T.DirectionalLight('#fff',3);S.sun.castShadow=true;S.sun.shadow.mapSize.set(2048,2048);const sc=S.sun.shadow.camera;sc.left=sc.bottom=-26;sc.right=sc.top=26;sc.near=1;sc.far=120;S.sun.shadow.bias=-.0004;S.sun.shadow.normalBias=.03;S.sun.target.position.set((x0+x1)/2,0,(z0+z1)/2-3);S.scene.add(S.sun,S.sun.target);
  S.mark=new T.Mesh(new T.RingGeometry(.2,.26,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#d8bc86',transparent:true,depthTest:false}));S.mark.visible=false;S.scene.add(S.mark);S.scene.traverse(o=>{if(o.isMesh)Light.patch(o.material)})}

// k: sky brightness, l: lamps, em: visible lamp glow, x: exposure, st: stars
const MODES={day:{sky:['#3d78b4','#8fb9da','#e4ebee'],sun:'#fff1dc',si:5,sp:[14,24,-20],k:1.5,l:.3,x:1,st:0,em:3.2,city:.03},
  dusk:{sky:['#3a4c76','#a59aa8','#f2c39e'],sun:'#ffab78',si:2.1,sp:[-30,9,-16],k:.75,l:.8,x:.92,st:.1,em:5,city:.5},
  night:{sky:['#060a18','#0e1630','#2c2f48'],sun:'#9fb2ff',si:.1,sp:[16,28,-14],k:.6,l:1,x:.8,st:1,em:6,city:.8}};
function setMode(k){const m=MODES[k];st.mode=k;const u=S.skyU,c=m.sky.map(h=>new T.Color(h).multiplyScalar(m.k));u.a.value.copy(c[0]);u.b.value.copy(c[1]);u.c.value.copy(c[2]);u.st.value=m.st;
  S.sun.color.set(m.sun);S.sun.intensity=m.si;S.sun.position.set(...m.sp).add(S.sun.target.position);
  mats.lit.emissiveIntensity=m.em;mats.city.emissiveIntensity=m.city;mats.water.emissiveIntensity=k==='day'?.02:.35;S.scene.fog=new T.Fog(c[2],P.up?90:90,P.up?560:760);
  Light.U.uSky.value.copy(c[0]).lerp(c[1],.6).multiplyScalar(Math.PI*.9);Light.U.uGnd.value.copy(S.sun.color).multiplyScalar(m.si*.16).add(c[1].clone().multiplyScalar(.5));
  const e=new T.Scene(),s=S.sky.clone();s.material=S.sky.material;s.position.set(0,0,0);e.add(s);const f=new T.Mesh(new T.CircleGeometry(700,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c[1].clone().multiplyScalar(.35)}));f.position.y=-4;e.add(f);
  S.pm=S.pm||new T.PMREMGenerator(R);S.envs&&Object.values(S.envs).forEach(v=>v.dispose());S.envs={Outside:S.pm.fromScene(e,.01,.1,1000)};S.scene.environment=S.envs.Outside.texture;
  R.shadowMap.needsUpdate=true;ui.modes&&ui.modes.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===k));const now=S;
  // plain even light until the baked files arrive, or if they never do
  const{uSky,uGnd}=Light.U,out=[uSky.value.clone(),uGnd.value.clone()],plain=()=>{uSky.value.setRGB(1,.9,.78);uGnd.value.setRGB(.55,.48,.4)};if(!Light.U.uOn.value)plain();
  return Light.load(P.id,k,S.charts.length).then(b=>{if(S===now&&st.mode===k){uSky.value.copy(out[0]);uGnd.value.copy(out[1]);Light.apply(b);st.exp=0;Object.keys(S.envs).forEach(n=>{if(n!=='Outside'){S.envs[n].dispose();delete S.envs[n]}});useEnv(st.room)}}).catch(x=>{console.warn('Walkthrough light not loaded',x);if(S===now&&st.mode===k){Light.free();plain()}})}
// glass, metal and stone reflect the room they are in: photographed once per room, on first entry
function useEnv(n){const r=P.rooms.find(q=>q[0]===n);if(!r||st.doll){S.scene.environment=S.envs.Outside.texture;return}
  if(!S.envs[n]){S.scene.environment=S.envs.Outside.texture;Light.U.uRon.value=0;const t=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),q=new T.CubeCamera(.1,900,t);q.position.set(r[1]+r[3]/2,1.7,r[2]+r[4]/2);q.updateMatrixWorld();S.mark.visible=false;q.update(R,S.scene);S.envs[n]=S.pm.fromCubemap(t.texture);t.dispose()}
  S.scene.environment=S.envs[n].texture}

/* ── movement ─────────────────────────────── */
const N=id=>P.nodes.find(n=>n[0]===id);
function push(p){for(let k=0;k<3;k++)for(const[a,b,c,d]of S.cols){const x=Math.max(a,Math.min(p.x,c)),z=Math.max(b,Math.min(p.z,d)),dx=p.x-x,dz=p.z-z,D=dx*dx+dz*dz,r=.27;if(D<r*r){if(D>1e-9){const l=Math.sqrt(D);p.x=x+dx/l*r;p.z=z+dz/l*r}else{const s=[p.x-a,c-p.x,p.z-b,d-p.z],i=s.indexOf(Math.min(...s));if(i==0)p.x=a-r;if(i==1)p.x=c+r;if(i==2)p.z=b-r;if(i==3)p.z=d+r}}}}
function clear(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.12);for(let i=1;i<n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;for(const[a,b,c,d]of S.cols)if(x>a-.18&&x<c+.18&&z>b-.18&&z<d+.18)return false}return true}
// shortest walk around walls and furniture: A* on a 20 cm grid, then pulled straight
function path(tx,tz){const C=.2,R0=.2;if(!S.grid){const xs=P.nodes.map(n=>n[2]),zs=P.nodes.map(n=>n[3]),x0=Math.min(...xs)-7,z0=Math.min(...zs)-7,w=Math.ceil((Math.max(...xs)+7-x0)/C),h=Math.ceil((Math.max(...zs)+7-z0)/C),g=new Uint8Array(w*h);
    for(const[a,b,c,d]of S.cols)for(let j=Math.max(0,Math.ceil((b-R0-z0)/C));j<h&&z0+j*C<d+R0;j++)for(let i=Math.max(0,Math.ceil((a-R0-x0)/C));i<w&&x0+i*C<c+R0;i++)g[j*w+i]=1;S.grid={x0,z0,w,h,g}}
  const{x0,z0,w,h,g}=S.grid,lim=(v,n)=>Math.max(0,Math.min(n-1,Math.round(v))),cell=(x,z)=>{const I=lim((x-x0)/C,w),J=lim((z-z0)/C,h);for(let r=0;r<40;r++){let best=-1,bd=1e9;for(let j=Math.max(0,J-r);j<=Math.min(h-1,J+r);j++)for(let i=Math.max(0,I-r);i<=Math.min(w-1,I+r);i++){const d=(i-I)**2+(j-J)**2;if(!g[j*w+i]&&d<bd){bd=d;best=j*w+i}}if(best>=0)return best}return J*w+I};
  const s=cell(st.pos.x,st.pos.z),e=cell(tx,tz),ei=e%w,ej=e/w|0,cost=new Float32Array(w*h).fill(1e9),from=new Int32Array(w*h).fill(-1),Q=[[s]];cost[s]=0;
  const H=n=>Math.hypot(n%w-ei,(n/w|0)-ej),f0=H(s);for(let k=0;k<Q.length&&from[e]<0&&s!==e;k++)for(let q=0;Q[k]&&q<Q[k].length;q++){const n=Q[k][q],i=n%w,j=n/w|0;for(let dj=-1;dj<2;dj++)for(let di=-1;di<2;di++){const a=i+di,b=j+dj,m=b*w+a;if(a<0||b<0||a>=w||b>=h||g[m]||(di&&dj&&(g[j*w+a]||g[b*w+i])))continue;const c=cost[n]+(di&&dj?1.414:1);if(c<cost[m]-1e-3){cost[m]=c;from[m]=n;const u=Math.max(k,Math.round((c+H(m)-f0)*4));(Q[u]=Q[u]||[]).push(m)}}}
  if(s!==e&&from[e]<0)return[];const pts=[];for(let n=e;n>=0;n=n===s?-1:from[n])pts.unshift({x:x0+n%w*C,z:z0+(n/w|0)*C});
  const out=[];let c={x:st.pos.x,z:st.pos.z},i=0;while(i<pts.length){let j=pts.length-1;while(j>i&&!clear(c.x,c.z,pts[j].x,pts[j].z))j--;out.push(c=pts[j]);i=j+1}return out}
function go(id){if(st.doll)doll(false);const n=N(id);st.route=[...path(n[2],n[3]),{x:n[2],z:n[3]}];st.dest=id;st.ghost=true;S.mark.visible=false;chip(id)}
function chip(id){ui.rooms.querySelectorAll('button').forEach(b=>{const on=b.dataset.n===id;b.setAttribute('aria-current',on);if(on)ui.rooms.scrollTo({left:b.offsetLeft-ui.rooms.clientWidth/2+b.offsetWidth/2,behavior:'smooth'})})}
function arrive(id){const n=N(id);st.at=id;ui.cap.innerHTML=`<b>${n[1]}</b>${n[5]?`<span>${n[5]}</span>`:''}`;ui.cap.classList.remove('on');void ui.cap.offsetWidth;ui.cap.classList.add('on');if(st.tour!=null){clearTimeout(st.tt);st.tt=setTimeout(()=>{if(st.tour==null)return;st.tour++;if(st.tour>=P.tour.length)return tour(false);go(P.tour[st.tour])},4200)}}
function tour(on){clearTimeout(st.tt);st.tour=on?0:null;ui.tour.textContent=on?'Stop tour':'Start guided tour';ui.tour.setAttribute('aria-pressed',on);if(on)go(P.tour[0]);else if(st.route)st.route=null,st.dest=null}
function doll(on){st.doll=on;S.top.visible=!on;R.shadowMap.needsUpdate=true;ui.doll.setAttribute('aria-pressed',on);ui.doll.textContent=on?'Back inside':'View from above';ui.cap.classList.remove('on');if(on){tour(false);st.route=null;S.scene.fog.far=3000;st.zoom=(P.box[2]-P.box[0])*(cam.aspect<1?1.6:1.3)}else setMode(st.mode)}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function step(dt,t){
  const p=st.pos,k=st.keys;let f=0,s=0;if(k.KeyW||k.ArrowUp)f++;if(k.KeyS||k.ArrowDown)f--;if(k.KeyA)s--;if(k.KeyD)s++;if(k.ArrowLeft)st.yaw+=dt*1.6;if(k.ArrowRight)st.yaw-=dt*1.6;
  if(f||s){if(st.tour!=null)tour(false);st.route=null;st.dest=null;S.mark.visible=false;const v=(k.ShiftLeft?5:2.7)*dt/Math.hypot(f,s);p.x+=(-Math.sin(st.yaw)*f+Math.cos(st.yaw)*s)*v;p.z+=(-Math.cos(st.yaw)*f-Math.sin(st.yaw)*s)*v;push(p);st.bob+=dt*9;st.ghost=false}
  else if(st.route){const q=st.route[0];if(q){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),v=Math.min(2.7,.7+d*1.7);st.spd+=((st.route.length>1?2.7:v)-st.spd)*Math.min(1,dt*4);const m=Math.min(d,st.spd*dt),ox=p.x,oz=p.z;if(d>1e-4){p.x+=dx/d*m;p.z+=dz/d*m}if(!st.ghost)push(p);
      if(d>.5&&!st.hold){const w=wrap(Math.atan2(-dx,-dz)-st.yaw);st.yaw+=w*Math.min(1,dt*2.6);st.pitch+=(-.02-st.pitch)*Math.min(1,dt*2)}
      st.bob+=m*3.2;if(d<.06||(!st.ghost&&Math.hypot(p.x-ox,p.z-oz)<m*.15)){st.route.shift();if(!st.route.length)S.mark.visible=false}}
    else if(st.dest){const w=wrap(N(st.dest)[4]*RAD-st.yaw);st.yaw+=w*Math.min(1,dt*2.8);st.pitch+=(-.06-st.pitch)*Math.min(1,dt*2.4);if(Math.abs(w)<.03){const id=st.dest;st.route=null;st.dest=null;st.spd=0;arrive(id)}}else st.route=null}
  if(st.doll){const[x0,z0,x1,z1]=P.box,cx=(x0+x1)/2,cz=(z0+z1)/2-2.5,r=st.zoom*Math.max(1,1.25/cam.aspect);st.ang+=st.drag?0:dt*.06;cam.position.set(cx+Math.sin(st.ang)*Math.cos(st.elev)*r,Math.sin(st.elev)*r,cz+Math.cos(st.ang)*Math.cos(st.elev)*r);cam.lookAt(cx,0,cz);}
  else{cam.position.set(p.x,1.62+Math.sin(st.bob)*.012,p.z);cam.rotation.set(st.pitch,st.yaw,0,'YXZ')}
  S.sky.position.copy(cam.position);mats.water.normalMap.offset.set(t*.013,t*.009);mats.flame.emissiveIntensity=2.6+Math.sin(t*11)*.5+Math.sin(t*17)*.4;S.mark.scale.setScalar(1+Math.sin(t*5)*.12);
  if(ui.dot){const v=ui.dot.ownerSVGElement.viewBox.baseVal,k=(q,a,n)=>Math.max(a+1.2,Math.min(a+n-1.2,q));ui.dot.setAttribute('transform',`translate(${k(p.x,v.x,v.width)} ${k(p.z,v.y,v.height)}) rotate(${-st.yaw/RAD})`)}
  const room=P.rooms.find(r=>p.x>=r[1]&&p.x<=r[1]+r[3]&&p.z>=r[2]&&p.z<=r[2]+r[4]);const nm=st.doll?'From above':room?room[0]:'Outside';if(nm!==st.room){st.room=nm;useEnv(nm);ui.now.textContent=nm+(room&&!st.doll?`, ${(room[3]).toFixed(1)} × ${(room[4]).toFixed(1)} m`:'');ui.plan.querySelectorAll('rect').forEach(r=>r.classList.toggle('on',r.dataset.r===nm))}}

/* ── interface ────────────────────────────── */
function mini(){const[x0,z0,x1,z1]=P.box,d=P.deck,q=P.pool,vz=Math.min(d[1],z0)-.5;return `<svg viewBox="${Math.min(d[0],x0)-.5} ${vz} ${Math.max(d[2],x1-x0)+1} ${z1-vz+3.5}" role="img" aria-label="Floor plan"><rect class="dk" x="${d[0]}" y="${d[1]}" width="${d[2]}" height="${d[3]}"/><rect class="pl" x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>${P.rooms.map(r=>`<rect data-r="${r[0]}" x="${r[1]}" y="${r[2]}" width="${r[3]}" height="${r[4]}"/>`).join('')}${P.walls.map(([a,b,c,e,o])=>{const L=Math.hypot(c-a,e-b),v=a===c;let p=0,s='';const l=(i,j,k)=>s+=`<line class="${k}" x1="${v?a:a+i}" y1="${v?b+i:b}" x2="${v?a:a+j}" y2="${v?b+j:b}"/>`;for(const[i,w,t]of o){l(p,i,'w');if(t!=='door')l(i,i+w,'g');p=i+w}l(p,L,'w');return s}).join('')}<g class="me"><path d="M0 0L-1.5 -2.6A3 3 0 0 1 1.5 -2.6Z"/><circle r=".5"/></g></svg>`}
function dom(){host=document.getElementById('walk');host.innerHTML=`<canvas tabindex="0" aria-label="3D view. Drag to look around, tap the floor to walk."></canvas>
 <header><svg viewBox="0 0 120 120" aria-hidden="true"><use href="#mark"/></svg><div><h2>${P.title}</h2><p>${P.place}</p></div><button class="x" aria-label="Close walkthrough">Close</button></header>
 <div class="cap" aria-live="polite"></div><aside><div class="plan">${mini()}</div><p class="now"></p></aside>
 <footer><div class="tools"><button class="gt" aria-pressed="false">Start guided tour</button><button class="doll" aria-pressed="false">View from above</button><div class="modes" role="group" aria-label="Time of day">${['day','dusk','night'].map(m=>`<button data-m="${m}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('')}</div></div>
 <nav aria-label="Rooms">${P.tour.map(i=>`<button data-n="${i}">${N(i)[1]}</button>`).join('')}</nav><p class="tip">Drag to look. Tap the floor to walk, or use W A S D. Layout and furniture are an artist’s model.</p></footer>`;
 const q=s=>host.querySelector(s);ui={cv:q('canvas'),cap:q('.cap'),plan:q('.plan'),now:q('.now'),rooms:q('nav'),tour:q('.gt'),doll:q('.doll'),modes:q('.modes'),dot:q('.me')};
 q('.x').onclick=close;ui.tour.onclick=()=>tour(st.tour==null);ui.doll.onclick=()=>doll(!st.doll);ui.modes.onclick=e=>{const m=e.target.dataset.m;if(m){setMode(m);if(st.doll)S.scene.fog.far=3000}};ui.rooms.onclick=e=>{const n=e.target.dataset.n;if(n){if(st.tour!=null)tour(false);go(n)}};
 const c=ui.cv;let d=null;c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);c.focus({preventScroll:true});d={x:e.clientX,y:e.clientY,m:0};st.hold=st.drag=true};
 c.onpointermove=e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.m+=Math.abs(dx)+Math.abs(dy);d.x=e.clientX;d.y=e.clientY;if(st.doll){st.ang-=dx*.006;st.elev=Math.max(.35,Math.min(1.5,st.elev+dy*.005))}else{const k=e.pointerType==='touch'?.0052:.0036;st.yaw+=dx*k;st.pitch=Math.max(-1.1,Math.min(1.1,st.pitch+dy*k))}};
 c.onpointerup=e=>{st.hold=st.drag=false;if(d&&d.m<8&&!st.doll){const b=c.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height*2-1)),cam);const h=r.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());if(h&&h.distanceTo(cam.position)<16){if(st.tour!=null)tour(false);st.dest=null;st.ghost=true;const q=st.route=path(h.x,h.z),z=q.at(-1);if(z){S.mark.position.set(z.x,.05,z.z);S.mark.visible=true}else st.route=null}}d=null};c.onpointercancel=()=>{d=null;st.hold=st.drag=false};
 c.addEventListener('wheel',e=>{e.preventDefault();if(st.doll)st.zoom=Math.max(16,Math.min(70,st.zoom*(1+e.deltaY*.001)))},{passive:false})}
const kd=e=>{if(e.code==='Escape')return close();if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)&&!e.metaKey&&!e.ctrlKey){if(e.target.closest&&e.target.closest('nav')&&/Left|Right/.test(e.code))return;st.keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault()}},ku=e=>{st.keys[e.code]=false},blur=()=>{st.keys={}};
function size(){const w=host.clientWidth,h=host.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:56;cam.updateProjectionMatrix()}
function start(id,canvas){build(id);R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});st0=0;R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.toneMapping=T.NoToneMapping;Light.init(R,innerWidth>700);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;cam=new T.PerspectiveCamera(64,1,.12,1600);
 const n=P.nodes[0];st={pos:{x:n[2],z:n[3]},yaw:n[4]*RAD,pitch:-.03,keys:{},bob:0,spd:0,at:n[0],ang:.5,elev:.92,zoom:34,tour:null}}
let last,opener,st0=0,slow=0,count=0;
// eyes adapt: brighter exposure in shade, darker in sun
function draw(dt,t){const m=MODES[st.mode],l=st.doll?null:Light.lum(cam.position),a=l??Light.lum({x:cam.position.x,y:1.6,z:cam.position.z})??Light.U.uSky.value.g*.6+m.si*.2,e=m.x*1.75/Math.pow(Math.max(a,.05),.74);st.exp=st.exp?st.exp+(e-st.exp)*Math.min(1,dt*2.2):e;Light.render(S.scene,cam,st.exp,t,st.doll)}
// slower phones step down quietly instead of stuttering
function pace(dt){if(st0>2||document.hidden)return;slow+=dt;if(++count<50)return;const a=slow/count;slow=count=0;if(a>.03&&st.warm){st0++;if(st0===1)R.setPixelRatio(Math.min(devicePixelRatio,1.1));if(st0===2)Light.q.ao=false;if(st0===3){R.setPixelRatio(.85);Light.q.ref=false}size()}st.warm=true}
function open(id){opener=document.activeElement;host=document.getElementById('walk');host.hidden=false;document.documentElement.classList.add('lock');P=PLANS[id];host.innerHTML='<p class="load">Opening the front door</p>';
 setTimeout(()=>{try{dom();start(id,ui.cv)}catch(e){console.error(e);host.innerHTML='<div class="load"><p>This device could not start the 3D view. The photos and floor details are on the listing page.</p><button class="x">Close</button></div>';host.querySelector('.x').onclick=()=>{host.hidden=true;document.documentElement.classList.remove('lock')};return}
  size();setMode(P.mode);chip(P.nodes[0][0]);arrive(P.nodes[0][0]);addEventListener('resize',size);addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',blur);ui.cv.focus({preventScroll:true});last=performance.now();const loop=t=>{raf=requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000);last=t;step(dt,t/1000);draw(dt,t/1000);pace(dt)};raf=requestAnimationFrame(loop)},60)}
function close(){cancelAnimationFrame(raf);clearTimeout(st.tt);st.tour=null;removeEventListener('resize',size);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',blur);S.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const k of['map','emissiveMap','bumpMap'])o.material[k]&&o.material[k].dispose();o.material.dispose()}});Object.values(S.envs).forEach(v=>v.dispose());S.pm.dispose();Light.dispose();R.dispose();R.forceContextLoss();host.hidden=true;host.innerHTML='';document.documentElement.classList.remove('lock');opener&&opener.focus&&opener.focus()}
return{open,close,plan:id=>{build(id);return{S,P,mats,MODES}},get dbg(){return{st,S,R,cam,P,mats,go,setMode,step,doll,clear,draw,useEnv}}};
})();
