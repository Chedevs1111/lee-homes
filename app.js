{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,root=document.documentElement;
const R=n=>'R'+Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,' '),M=n=>'R'+(n/1e6).toFixed(2).replace(/\.?0+$/,'')+' million';
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* logo */
const G=LOGOS[LEE.logo]||LOGOS[1],mark=`<svg class="m" viewBox="0 0 120 120"><use href="#mark"/></svg>`,wb=G.wbox,wordSvg=`<svg class="t" viewBox="${wb.join(' ')}">${G.word}</svg>`;
$('#defs').innerHTML=`<symbol id="mark" viewBox="0 0 120 120">${G.mark}</symbol>`;
$('.logo').innerHTML=(G.sig?'':`<svg class="m" viewBox="0 0 120 120">${G.mark.replace(/(id="|#)([wcs]\d)/g,'$1h$2')}</svg>`)+wordSvg;
$('.big').innerHTML=`<svg viewBox="${wb.join(' ')}">${G.word}</svg>`;
$('#intro .im').innerHTML=`<svg viewBox="0 0 120 120">${G.mark.replace(/(id="|#)([wcs]\d)/g,'$1i$2').replace(/stroke="/g,'pathLength="1" stroke="')}</svg>`;
root.style.setProperty('--am',`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M40 62V49A10 10 0 0 1 60 49V62Z"/></svg>')}")`);
root.classList.add('js');setTimeout(()=>$('#intro').remove(),calm?0:3400);

/* parallax + header, one loop */
const px=$$('[data-p]').map(e=>({e,k:+e.dataset.p,b:e.parentElement}));const rib=$('.ribbon p');
rib.innerHTML=[...new Set(HOMES.map(h=>h.suburb))].join('<i></i>');
let ly=0,tick=false;
const frame=()=>{tick=false;const y=scrollY,H=innerHeight;$('#top').classList.toggle('solid',y>H*.7);if(Math.abs(y-ly)>6){$('#top').classList.toggle('up',y>ly&&y>H*.5&&!$('#menu.open'));ly=y}
  if(calm)return;for(const{e,k,b}of px){const r=b.getBoundingClientRect();if(r.bottom<-50||r.top>H+50)continue;const p=(r.top+r.height/2-H/2)/(H/2+r.height/2),ex=e.offsetHeight-r.height;e.style.transform=`translate3d(0,${(-ex/2-Math.max(-1,Math.min(1,p))*ex/2).toFixed(1)}px,0)`}
  const rr=rib.parentElement.getBoundingClientRect();if(rr.bottom>0&&rr.top<H)rib.style.transform=`translate3d(${-(H-rr.top)*.7}px,0,0)`};
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(frame)}},{passive:true});addEventListener('resize',frame);

/* reveals */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
const watch=(els,c)=>els.forEach((e,i)=>{if(calm)return;c&&e.classList.add(c);e.style.setProperty('--dl',(i%4)*.09+'s');io.observe(c==='cl'?e.parentElement:e);if(c==='cl'){const o=new IntersectionObserver(x=>{if(x[0].isIntersecting){e.classList.add('in');o.disconnect()}},{threshold:.12});o.observe(e.parentElement)}});
$$('.sp').forEach(h=>{if(calm)return;h.setAttribute('aria-label',h.textContent);h.innerHTML=h.textContent.split(' ').map((w,i)=>`<span aria-hidden="true"><i style="--i:${i}">${w}</i></span>`).join(' ');h.classList.add('w');io.observe(h)});

/* 3D tours */
const order=['ridge','sandhurst','penthouse'],lazy=src=>new Promise((y,n)=>{const s=document.createElement('script');s.src=src;s.onload=y;s.onerror=n;document.body.append(s)});
let ready;const walk=async(id,b)=>{const t=b&&b.textContent;if(b)b.textContent='Opening…';try{ready=ready||(async()=>{await lazy('vendor/three.min.js');await lazy('houses.js');await lazy('light.js');await lazy('walk.js')})();await ready;if($('#sheet').open){$('#sheet').dataset.back=location.hash;$('#sheet').close()}Walk.open(id)}catch(e){console.error(e);ready=null;if(b)b.textContent='Could not load, try again';return}if(b)b.textContent=t};
$('.tours').innerHTML=order.map(id=>{const h=HOMES.find(x=>x.tour===id);return `<button class="tour" data-t="${id}"><img loading="lazy" src="img/tour-${id}.jpg" alt="3D view of ${h.name}"><div><span><h3>${h.name}</h3>${h.suburb}, ${h.city}. ${M(h.price)}</span><span class="btn">Walk inside</span></div></button>`}).join('');
$('.tours').onclick=e=>{const t=e.target.closest('.tour');if(t)walk(t.dataset.t,$('.btn',t))};

/* collection */
let saved=new Set(store.get('lee-saved',[])),all=false,f={c:'',d3:false,sv:false};
const heart='<svg viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.300 3.500 9.200A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.500C20.500 15.300 12 20.500 12 20.500Z"/></svg>';
const svb=h=>`<button class="sv" data-s="${h.id}" aria-pressed="${saved.has(h.id)}" aria-label="Shortlist ${h.name}">${heart}</button>`;
const facts=h=>`${h.beds} bed, ${h.baths} bath, ${h.floor.toLocaleString('en').replace(',',' ')} m²`;
const list=()=>{const q=$('#q').value.trim().toLowerCase(),t=$('#type').value,b=+$('#beds').value,m=+$('#max').value,s=$('#sort').value;
  const L=HOMES.filter(h=>(!f.c||h.city===f.c)&&(!t||h.type===t)&&h.beds>=b&&(!m||h.price<=m)&&(!f.d3||h.tour)&&(!f.sv||saved.has(h.id))&&(!q||[h.name,h.suburb,h.city,h.type,...h.features].join(' ').toLowerCase().includes(q)));
  return L.sort((a,c)=>s==='d'?c.price-a.price:s==='a'?a.price-c.price:s==='s'?c.floor-a.floor:(!!c.tour-!!a.tour))};
const draw=()=>{const L=list(),any=f.c||f.d3||f.sv||$('#q').value||$('#type').value||+$('#beds').value||+$('#max').value,S=all||any?L:L.slice(0,12);
  $('#count').textContent=L.length===30?'All 30 homes, 16 in Johannesburg and 14 in Pretoria.':`${L.length} ${L.length===1?'home matches':'homes match'} your choices.`;
  $('#grid').innerHTML=S.map((h,i)=>`<article class="card${h.tour&&!any&&$('#sort').value==='f'?' wide':''}"><button class="ph" data-o="${h.id}" aria-label="Open ${h.name}"><img class="a" loading="lazy" src="${h.img}" alt="${h.name}, ${h.suburb}"><img class="b" loading="lazy" src="${h.gallery.find(g=>g.includes('/i'))}" alt="">${h.tour?'<span class="d3">3D walkthrough</span>':''}</button>${svb(h)}<h3><button data-o="${h.id}">${h.name}</button></h3><p>${h.suburb}, ${h.city}</p><p>${facts(h)}</p><p class="pr">${M(h.price)}</p></article>`).join('')||`<p class="none">${f.sv&&!saved.size?'Your shortlist is empty. Tap the heart on any home to keep it here.':'No homes match yet. Try a higher price or fewer bedrooms.'}</p>`;
  $('.more').hidden=S.length===L.length;$('#more').textContent=`Show all ${L.length} homes`;watch($$('#grid .card'),'rv')};
const redraw=()=>document.startViewTransition&&!calm?document.startViewTransition(draw):draw();
const city=c=>{f.c=c;$$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c))};
const tally=()=>{$('#saved b').textContent=saved.size;store.set('lee-saved',[...saved])};
$('.seg').onclick=e=>{if(e.target.dataset.c!=null){city(e.target.dataset.c);redraw()}};['type','beds','max','sort'].forEach(i=>$('#'+i).onchange=redraw);$('#q').oninput=draw;
$('#only3d').onclick=e=>{f.d3=!f.d3;e.target.setAttribute('aria-pressed',f.d3);redraw()};const sv=v=>{f.sv=v;$('#onlysaved').setAttribute('aria-pressed',v);redraw()};$('#onlysaved').onclick=()=>sv(!f.sv);$('#saved').onclick=()=>{sv(true);$('#homes').scrollIntoView()};
$('#more').onclick=()=>{all=true;draw()};
$('#find').onsubmit=e=>{e.preventDefault();city($('#f-city').value);$('#beds').value=$('#f-beds').value;$('#max').value=$('#f-max').value;draw();$('#homes').scrollIntoView()};
$$('.duo a').forEach(a=>{const n=HOMES.filter(h=>h.city===a.dataset.city).length;$('.go',a).textContent=`See ${n} homes`;a.onclick=()=>{city(a.dataset.city);draw()}});
document.addEventListener('click',e=>{const s=e.target.closest('[data-s]'),o=e.target.closest('[data-o]'),y=e.target.closest('[data-why]');if(s){const i=s.dataset.s;saved.has(i)?saved.delete(i):saved.add(i);tally();$$(`[data-s="${i}"]`).forEach(b=>b.setAttribute('aria-pressed',saved.has(i)));if(f.sv)redraw()}else if(o)location.hash=o.dataset.o;if(y)$('#e-home').value=y.dataset.why});

/* listing sheet */
const pay=(p,r,y)=>{const i=r/1200,n=y*12;return p*i/(1-(1+i)**-n)};
const duty=v=>{for(const[a,b,r]of[[13310000,1241456,.13],[2994800,106784,.11],[2329300,53544,.08],[1663800,13614,.06],[1210000,0,.03]])if(v>a)return b+(v-a)*r;return 0};
const sheet=$('#sheet');const show=h=>{const near=HOMES.filter(x=>x!==h&&x.city===h.city).sort((a,b)=>Math.abs(a.price-h.price)-Math.abs(b.price-h.price)).slice(0,3);
  sheet.innerHTML=`<div class="sx"><button data-s="${h.id}" aria-pressed="${saved.has(h.id)}" class="svt">Shortlist</button><button class="cl">Close</button></div><div class="gal" tabindex="0" aria-label="Photos of ${h.name}">${[h.img,...h.gallery].map((g,i)=>`<img src="${g}" alt="${h.name}, photo ${i+1}">`).join('')}</div><div class="gn"><button aria-label="Previous photo">←</button><button aria-label="Next photo">→</button></div>
  <div class="sb"><div><h2 id="s-title">${h.name}</h2><p>${h.type} in ${h.suburb}, ${h.city}. Reference ${h.ref}</p><div class="fx">${[[h.beds,'bedrooms'],[h.baths,'bathrooms'],[h.garages,h.erf?'garages':'parking bays'],[h.floor.toLocaleString('en').replace(',',' ')+' m<sup>2</sup>','home'],...(h.erf?[[h.erf.toLocaleString('en').replace(',',' ')+' m<sup>2</sup>','stand']]:[])].map(x=>`<p><b>${x[0]}</b><span>${x[1]}</span></p>`).join('')}</div><p class="tx">${h.text}</p><ul>${h.features.map(x=>`<li>${x}</li>`).join('')}</ul></div>
  <aside class="buy"><strong>${M(h.price)}</strong><p>About ${R(pay(h.price*.8,LEE.primeRate,20))} a month with a 20% deposit, over 20 years at prime. Transfer duty ${R(duty(h.price))}.</p>${h.tour?'<button class="btn w3">Walk through in 3D</button>':''}<button class="btn vw">Arrange a viewing</button><p>${LEE.phone}</p></aside></div>
  <div class="sim"><h3>Also in ${h.city}</h3><div>${near.map(x=>`<button data-o="${x.id}"><img loading="lazy" src="${x.img}" alt=""><b>${x.name}</b>${x.suburb}, ${M(x.price)}</button>`).join('')}</div></div>`;
  const g=$('.gal',sheet),mv=d=>g.scrollBy({left:d*g.firstChild.offsetWidth,behavior:calm?'auto':'smooth'});$$('.gn button',sheet).forEach((b,i)=>b.onclick=()=>mv(i?1:-1));g.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();mv(e.key==='ArrowRight'?1:-1)}};
  $('.cl',sheet).onclick=()=>sheet.close();const w=$('.w3',sheet);if(w)w.onclick=()=>walk(h.tour,w);$('.vw',sheet).onclick=()=>{$('#e-home').value=h.name;sheet.close();$('#contact').scrollIntoView();$('#e-name').focus({preventScroll:true})};
  if(!sheet.open)sheet.showModal();sheet.scrollTop=0;root.classList.add('lock')};
sheet.onclose=()=>{root.classList.remove('lock');if(location.hash.startsWith('#home-')){const y=scrollY;history.replaceState(null,'',location.pathname+location.search);scrollTo({top:y,behavior:'instant'})}};
const route=()=>{const h=HOMES.find(x=>'#'+x.id===location.hash);if(h)show(h);else if(sheet.open)sheet.close()};addEventListener('hashchange',route);

/* areas: suburbs at true latitude and longitude, no streets drawn */
const W=760,X=l=>(l-27.93)/(28.42-27.93)*W,K=W/((28.42-27.93)*Math.cos(26*Math.PI/180)*111.3),Y=l=>(-25.735-l)*111*K+10,Ht=Y(-26.2);
$('.plot').innerHTML=`<svg viewBox="0 0 ${W} ${Ht.toFixed(0)}" role="group" aria-label="Homes plotted by suburb"><path d="M${X(28.06)} ${Y(-26.1)}L${X(28.235)} ${Y(-25.79)}" stroke="#fff" stroke-opacity=".3" stroke-dasharray="2 8" fill="none"/><text class="ct" x="${X(28.14)}" y="${Y(-26.12)}">Johannesburg</text><text class="ct" x="${X(27.995)}" y="${Y(-25.76)}">Pretoria</text><path d="M0 ${Ht-24}v8h${10*K}v-8" fill="none" stroke="#fff"/><text x="0" y="${Ht-34}">10 km</text>${HOMES.map(h=>{const x=X(h.lng),y=Y(h.lat),r=x>W*.6;return `<g class="pin" tabindex="0" role="button" aria-label="${h.name}, ${h.suburb}" data-o="${h.id}"><circle cx="${x}" cy="${y}" r="20"/><path d="M${x-5} ${y+7}V${y-3}a5 5 0 0 1 10 0V${y+7}Z"/><text x="${x+(r?-16:16)}" y="${y+5}" text-anchor="${r?'end':'start'}">${h.suburb}, ${M(h.price)}</text></g>`}).join('')}</svg>`;
$('.list').innerHTML=['Johannesburg','Pretoria'].map(c=>`<h3>${c}</h3>`+HOMES.filter(h=>h.city===c).sort((a,b)=>a.suburb<b.suburb?-1:1).map(h=>`<button data-o="${h.id}">${h.suburb}</button>`).join('')).join('');
const lit=(e,on)=>{const o=e.target.closest('.map [data-o]');if(o)$$(`.map [data-o="${o.dataset.o}"]`).forEach(x=>{x.classList.toggle('on',on);if(on&&x.matches('.pin')&&!x.contains(e.target))x.parentNode.append(x)})};const map=$('.map');map.onmouseover=map.onfocusin=e=>lit(e,true);map.onmouseout=e=>lit(e,false);map.addEventListener('focusin',e=>lit(e,true));map.addEventListener('focusout',e=>lit(e,false));map.onkeydown=e=>{if(e.target.matches('.pin')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();location.hash=e.target.dataset.o}};

/* calculator */
$('#c-rate').value=LEE.primeRate;const calc=()=>{const p=+$('#c-price').value,d=+$('#c-dep').value,r=+$('#c-rate').value,y=+$('#c-term').value,dep=p*d/100,t=duty(p);$('#o-price').textContent=M(p);$('#o-dep').textContent=d+'%';$('#o-rate').textContent=r.toFixed(2)+'%';$('#o-term').textContent=y+' years';$('#r-month').textContent=R(pay(p-dep,r,y));$('#r-dep').textContent=R(dep);$('#r-duty').textContent=R(t);$('#r-cash').textContent=R(dep+t)};$('.calc form').oninput=calc;calc();

/* contact */
$('#e-home').innerHTML='<option>Not sure yet</option><option>Selling my home</option>'+HOMES.map(h=>`<option value="${h.name}">${h.name}, ${h.suburb}</option>`).join('');
$('#info').innerHTML=[['Call',`<a href="tel:${LEE.phone.replace(/ /g,'')}">${LEE.phone}</a>`],['WhatsApp',LEE.whatsapp],['Email',`<a href="mailto:${LEE.email}">${LEE.email}</a>`],['Hours',LEE.hours]].map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('');$('#off').innerHTML=LEE.jhb+'<br>'+LEE.pta+'<br>'+LEE.phone+'<br>'+LEE.email;
const td=new Date();$('#e-date').min=`${td.getFullYear()}-${String(td.getMonth()+1).padStart(2,'0')}-${String(td.getDate()).padStart(2,'0')}`;
$('#enq').onsubmit=e=>{e.preventDefault();const v=i=>$('#e-'+i).value.trim(),m=`Hello Lee Homes, my name is ${v('name')}.\nI would like to talk about: ${v('home')}.${v('date')?`\nPreferred day: ${v('date')}.`:''}${v('msg')?`\n${v('msg')}`:''}\nYou can reach me on ${v('con')}.`;$('#sent pre').textContent=m;$('#s-wa').href='https://wa.me/'+LEE.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(m);$('#s-em').href=`mailto:${LEE.email}?subject=${encodeURIComponent('Viewing request: '+v('home'))}&body=${encodeURIComponent(m)}`;$('#sent').hidden=false;$('#sent').scrollIntoView({block:'nearest'})};
$$('[data-lee]').forEach(e=>e.textContent=LEE[e.dataset.lee]);$$('.pv').forEach(b=>b.onclick=()=>{$('#privacy').showModal();$('#privacy').scrollTop=0});$('#privacy .px').onclick=()=>$('#privacy').close();
$('#s-cp').onclick=async e=>{try{await navigator.clipboard.writeText($('#sent pre').textContent);e.target.textContent='Copied'}catch{e.target.textContent='Select the text above'}setTimeout(()=>e.target.textContent='Copy',2500)};
$('#cr p').innerHTML='From Unsplash: '+CREDITS.map(c=>`<a href="${esc(c[1])}" target="_blank" rel="noopener">${esc(c[0])}</a>`).join(', ')+'.';
$('#burger').onclick=e=>{const o=$('#menu').classList.toggle('open');e.target.setAttribute('aria-expanded',o);e.target.textContent=o?'Close':'Menu'};$('#menu').onclick=()=>{$('#menu').classList.remove('open');$('#burger').textContent='Menu';$('#burger').setAttribute('aria-expanded',false)};

draw();tally();watch($$('.arch'),'cl');watch($$('.tour,.duo h3,.duo p,.steps li,.calc,.qs details,.split details,#enq,.lead>p'),'rv');frame();route();
}
