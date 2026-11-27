(()=> {
const store='mypilot.sharedTracks.v1';
let data=JSON.parse(localStorage.getItem(store)||'{"tracks":{},"links":{}}');
const id=f=>JSON.stringify([f.category,f.date,f.registration,f.off,f.on]);
const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
function save(next){localStorage.setItem(store,JSON.stringify(next));data=next}
window.MyPilotTracks={getSnapshot:()=>structuredClone(data),setSnapshot:next=>{data=next;render()}};
function parseKml(raw){
 const doc=new DOMParser().parseFromString(raw,'application/xml');
 if(doc.querySelector('parsererror'))throw Error('Neplatné KML');
 const segments=[];
 for(const node of doc.getElementsByTagNameNS('*','LineString')){
 const c=node.getElementsByTagNameNS('*','coordinates')[0];
 if(c)segments.push(c.textContent.trim().split(/\s+/).map(v=>{const [lon,lat]=v.split(',').map(Number);return [lat,lon]}));
 }
 for(const node of doc.getElementsByTagNameNS('*','Track')){
 const pts=Array.from(node.getElementsByTagNameNS('*','coord'),c=>{const [lon,lat]=c.textContent.trim().split(/\s+/).map(Number);return [lat,lon]});
 if(pts.length)segments.push(pts);
 }
 return segments.filter(p=>p.length>1&&p.every(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180));
}
function draw(segments){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 640 360');svg.style.width='100%';svg.style.background='#0a111e';
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const lat=segments[0][0][0],cos=Math.max(.01,Math.cos(lat*Math.PI/180));
 for(const seg of segments)for(const [y,x] of seg){minX=Math.min(minX,x*cos);maxX=Math.max(maxX,x*cos);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 const scale=Math.min(600/Math.max(maxX-minX,1e-8),320/Math.max(maxY-minY,1e-8));
 for(const seg of segments){const p=document.createElementNS(ns,'polyline');p.setAttribute('points',seg.map(([y,x])=>[20+(x*cos-minX)*scale,340-(y-minY)*scale].join(',')).join(' '));p.setAttribute('fill','none');p.setAttribute('stroke','#69b7ff');p.setAttribute('stroke-width','2');svg.append(p)}
 if(!window.L)return svg;
 const div=el('div');div.style.height='320px';div.style.borderRadius='10px';
 requestAnimationFrame(()=>{if(!div.isConnected)return;const map=L.map(div);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);const line=L.polyline(segments,{color:'#1675ce',weight:3}).addTo(map);map.fitBounds(line.getBounds(),{padding:[15,15]});});return div;
}
const oldRender=render;
render=function(){oldRender();const rows=flights.filter(f=>view==='all'||f.category===view).slice().reverse();document.querySelectorAll('#list article').forEach((a,i)=>{
 const f=rows[i],track=data.tracks[data.links[id(f)]]; const edit=el('button','Upravit let'),del=el('button','Smazat let');a.append(edit,del);edit.onclick=()=>{const form=document.querySelector('#form');form.style.display='grid';for(const field of form.elements){if(field.name&&Object.hasOwn(f,field.name))field.value=f[field.name]??'';}form.scrollIntoView();const original=form.onsubmit;form.onsubmit=async ev=>{ev.preventDefault();const patch=Object.fromEntries(new FormData(form));for(const k of nums){if((k==='dayLand'||k==='nightLand')&&f[k]==null&&patch[k]===''){patch[k]=null;continue}patch[k]=Number(patch[k]);}if(patch.total<=0||patch.pic+patch.dual>patch.total||patch.night>patch.total||patch.ifr>patch.total){alert('Zkontrolujte časy');return}const updated={...f,...patch},nextFlights=flights.map(g=>g===f?updated:g),next=JSON.parse(JSON.stringify(data));if(id(updated)!==id(f)&&next.links[id(f)]){next.links[id(updated)]=next.links[id(f)];delete next.links[id(f)]}try{localStorage.setItem(key,JSON.stringify(nextFlights));save(next)}catch(e){localStorage.setItem(key,JSON.stringify(flights));alert(e.message);return}flights=nextFlights;form.onsubmit=original;form.reset();form.style.display='none';render()};};del.onclick=()=>{if(!confirm('Smazat tento let?'))return;const next=flights.filter(g=>g!==f);try{localStorage.setItem(key,JSON.stringify(next));flights=next;render()}catch(e){alert(e.message)}};
 if(track){a.append(el('h4','Shared Flight Track · celá dostupná trasa'),draw(track.segments),el('small','Celá dostupná GPS trasa; letové údaje beze změny. Mapový podklad vyžaduje internet.'))}
 const input=el('input');input.type='file';input.accept='.kml';input.multiple=true;
 const label=el('label','Připojit celou trasu (KML, více souborů)');label.append(input);a.append(label);
 input.onchange=async()=>{try{const segments=[];for(const file of input.files)segments.push(...parseKml(await file.text()));if(!segments.length)throw Error('Žádná platná trasa');
 const matches=flights.filter(g=>g.category===f.category&&g.date===f.date&&g.registration===f.registration);
 const shared=matches.length>1&&confirm('Připojit celou trasu ke všem '+matches.length+' zápisům tohoto dne a letadla?');
 const next=JSON.parse(JSON.stringify(data)),tid=crypto.randomUUID();next.tracks[tid]={segments};for(const g of shared?matches:[f])next.links[id(g)]=tid;save(next);render();
 }catch(e){alert(e.message)}};
 });};
render();
const imp=el('input');imp.type='file';imp.accept='.json';const lab=el('label','Import soukromé zálohy MyPilot (nahradí místní data)');lab.append(imp);document.querySelector('#export').after(lab);
imp.onchange=async()=>{try{const x=JSON.parse(await imp.files[0].text());if(!Array.isArray(x.flights)||!x.tracks||!x.links||!x.flights.every(f=>typeof f.date==='string'&&Number.isFinite(f.total))||!Object.values(x.tracks).every(t=>Array.isArray(t.segments)&&t.segments.every(s=>Array.isArray(s)&&s.length>1&&s.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180)))||!Object.values(x.links).every(t=>Object.hasOwn(x.tracks,t)))throw Error('Neplatná záloha');if(!confirm('Nahradit místní zápisy a trasy? Nejprve si ulož zálohu.'))return;const prev=localStorage.getItem(key);try{localStorage.setItem(key,JSON.stringify(x.flights));save({tracks:x.tracks,links:x.links})}catch(e){if(prev===null)localStorage.removeItem(key);else localStorage.setItem(key,prev);throw e}flights=x.flights;render()}catch(e){alert(e.message)}};
const backup=el('button','Export kompletní zálohy JSON');document.querySelector('#export').after(backup);backup.onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({flights,...data})],{type:'application/json'}));a.download='mypilot-backup-complete.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
})();