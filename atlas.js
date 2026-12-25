'use strict';
const $=id=>document.getElementById(id), all=window.catalog, proj=$('project'), view=$('viewer');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(u,l)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(l)+' ↗</a>';
const pic=(v,c='',lazy=true)=>'<img '+(lazy?'loading="lazy" ':'')+'class="'+c+'" src="'+esc(window.webEdition&&lazy?v.f.replace('media/','thumbs/'):v.f)+'" alt="'+esc(v.l)+'" draggable="false">';
const unique=a=>Array.from(new Set(a)),fmt=n=>n.toLocaleString('en-US'),plan=v=>v.t==='Unit'||v.t==='Floor',inside=v=>v.t==='Interior',resale=v=>v.g.startsWith('Resale');
const lookup=id=>all.find(x=>x.id===id);
const norm=s=>s.toLowerCase().replace(/bangalore/g,'bengaluru').replace(/[^a-z0-9]/g,'');
const amount=s=>{const m=(s||'').replace(/,/g,'').match(/^₹\s*([\d.]+)\s*(cr|lac|lakh|l\b)/i);return m?Number.parseFloat(m[1])*(m[2].toLowerCase()==='cr'?1:.01):0};
let saved=new Set(),onlySaved=false,limit=24,cur,tab,filterB='',selected,pinned=null,sequence=[];
try{saved=new Set(JSON.parse(localStorage.lodhaSaved||'[]'))}catch{}
const rank=['lodha-elisium','lodha-lincoln-square','lodha-world-one','lodha-one-pune','lodha-avalon','lodha-malabar','lodha-alibaug','lodha-elise-worli','lodha-amara','lodha-fiorenza','lodha-sterling','lodha-new-cuffe-parade','lodha-azur','lodha-panache','no1-grosvenor-square','lodha-world-view','lodha-mahalaxmi-bellevue','lodha-palais','lodha-imperia','lodha-bel-air','lodha-aurum-grande','lodha-splendora'];
for(const p of all){
 p.pl=p.items.filter(plan);p.ins=p.items.filter(inside);p.sets=p.pl.filter(v=>p.ins.some(i=>i.u===v.u)&&(resale(v)||v.tour));
 p.tours=p.sets.filter(v=>v.tour);
 p.beds=unique([...p.items,...p.offers].map(x=>x.b).filter(b=>b&&Number(b)>0&&Number(b)<15)).sort((a,b)=>a-b);
 p.costs=p.offers;
 p.prices=p.costs.filter(v=>v.price).sort((a,b)=>(amount(a.price)||Infinity)-(amount(b.price)||Infinity));
 p.areas=p.costs.concat(p.items.filter(i=>i.rooms||i.a)).map(i=>Number(i.a)).filter(Boolean);
 p.find=norm([p.name,p.loc,p.id,p.city,p.filing||'',p.refs.map(r=>r[0]).join(' '),p.items.map(v=>v.l).join(' ')].join(' '));
 p.order=rank.includes(p.id)?rank.indexOf(p.id):10000-(p.official?2300:0)-(p.sets.length?1300:0)-(p.pl.length&&p.ins.length?500:0)-p.pl.length*4-p.ins.length;
}
saved=new Set([...saved].filter(id=>lookup(id)));
const tabs=[...document.querySelectorAll('[data-kind]')];
for(const btn of tabs){
 const k=btn.dataset.kind;
 btn.querySelector('small').textContent=all.filter(p=>k==='plans'?p.pl.length:k==='Interior'?p.ins.length:true).length;
 btn.onclick=()=>{onlySaved=false;$('kind').value=k;render()};
}
$('numbers').innerHTML='<div><b>'+fmt(all.length)+'</b> records</div><div><b>'+fmt(unique(all.flatMap(p=>p.pl.map(i=>i.f))).length)+'</b> plans &nbsp; / &nbsp; <b>'+fmt(unique(all.flatMap(p=>p.ins.map(i=>i.f))).length)+'</b> interiors</div>';
for(const mode of ['tiles','lines'])$(mode).onclick=()=>{
 $('grid').classList.toggle('list',mode==='lines');
 for(const b of ['tiles','lines'])$(b).setAttribute('aria-pressed',b===mode);
};
$('top').onclick=()=>scrollTo(0,0);
const opts=arr=>arr.map(k=>'<option>'+esc(k)+'</option>').join('');
$('city').innerHTML+=opts(unique(all.map(p=>p.city)).sort());
const bedopts=a=>a.map(b=>'<option value="'+esc(b)+'">'+esc(b)+' BHK</option>').join('');
$('bed').innerHTML+=bedopts(unique(all.flatMap(p=>p.beds)).sort((a,b)=>a-b));
function offerMatch(v){
 const a=+$('amin').value,z=+$('amax').value,b=+$('budget').value,basis=$('basis').value,bed=$('bed').value;
 const n=Number(v.a),c=amount(v.price);
 return (!bed||v.b===bed)&&(!basis||v.l.toLowerCase().includes(basis.toLowerCase()))&&(!a||n>=a)&&(!z||n&&n<=z)&&(!b||c&&c<=b&&!v.price.includes('–'));
}
function check(p){
 const term=norm($('search').value),kind=$('kind').value,bed=$('bed').value,city=$('city').value;
 if((onlySaved&&!saved.has(p.id))||(city&&city!==p.city)||(bed&&!p.beds.includes(bed))||(term&&!p.find.includes(term)))return false;
 const tagged=v=>!bed||v.b===bed;
 if(kind&&!({rera:p.filing,tour:p.tours.some(tagged),officialGap:p.official&&!p.pl.length,official:p.official,plans:p.pl.some(tagged),both:p.pl.some(tagged)&&p.ins.length,matched:p.sets.some(tagged),Interior:p.ins.some(tagged),rooms:p.items.some(v=>v.rooms&&tagged(v)),Floor:p.pl.some(v=>v.t==='Floor'),Site:p.items.some(v=>v.t==='Site'),pdf:p.refs.some(v=>v[0]==='Local brochure'),gaps:!p.pl.length})[kind])return false;
 return !['basis','amin','amax','budget'].some(k=>$(k).value)||p.costs.concat(p.items.filter(x=>x.rooms||x.a&&!resale(x))).some(offerMatch)
}
function save(k){saved.has(k)?saved.delete(k):saved.add(k);try{localStorage.lodhaSaved=JSON.stringify([...saved])}catch{}render(false);if(proj.open)$('psave').textContent=saved.has(k)?'♥ Saved':'♡ Save'}
function render(reset=true){
 if(reset)limit=24;
 let controls=[...document.querySelectorAll('#search,.tools input,.tools select:not(#sort)')];
 let active=controls.filter(el=>el.value).length+Number(onlySaved);
 $('filterStatus').textContent=active?' · '+active+' active filter'+(active===1?'':'s'):'';
 $('fav').setAttribute('aria-pressed',onlySaved);
 const kind=$('kind').value;
 const simple=tabs.some(t=>t.dataset.kind===kind);
 tabs.forEach(btn=>btn.setAttribute('aria-pressed',!onlySaved&&btn.dataset.kind===kind));
 const advancedCount=controls.filter(el=>el.value&&el.closest('#advanced')&&(el.id!=='kind'||!simple)).length;
 $('more').lastChild.textContent='Filters'+(advancedCount?' ('+advancedCount+')':'');
 $('more').classList.toggle('active',!$('advanced').hidden||advancedCount>0);
 $('more').setAttribute('aria-expanded',!$('advanced').hidden);
 let list=all.filter(check),s=$('sort').value;
 list.sort((a,b)=>(s==='az'?0:s==='plans'?b.pl.length-a.pl.length:s==='interiors'?b.ins.length-a.ins.length:a.order-b.order)||a.name.localeCompare(b.name));
 $('fav').innerHTML='Saved <small>'+saved.size+'</small>';
 $('filterStatus').parentNode.hidden=!active;
 if(kind)$('filterStatus').textContent+=' · '+$('kind').selectedOptions[0].text;
 $('count').textContent=list.length+(onlySaved?' saved':'')+(list.length===1?' record':' records');
 $('grid').innerHTML=list.slice(0,limit).map(p=>{
 const bed=$('bed').value;
 const suitable=v=>!bed||v.b===bed;
 const plan1=p.tours.find(suitable)||p.sets.find(suitable)||p.pl.find(suitable)||p.pl[0];
 const photos=p.ins.filter(suitable);
 const cover=(plan1?.tour&&photos.find(v=>v.u===plan1.u))||photos.find(v=>/living room/i.test(v.l))||photos[0]||p.ins[0]||(p.cover&&{f:p.cover,l:p.name});
 const sheet=kind==='Site'?p.items.find(x=>x.t==='Site'):kind==='Floor'?p.pl.find(x=>x.t==='Floor'):kind==='rooms'?p.pl.find(v=>v.rooms&&suitable):kind==='rera'?p.pl[0]:plan1;
 const drawing=['plans','Floor','Site','rera','rooms'].includes(kind)||!cover;
 const asset=drawing?sheet||plan1:cover;
 const offers=p.prices.filter(offerMatch);
 const pr=offers.find(v=>!/month/i.test(v.price))?.price||offers[0]?.price;
 const areas=p.costs.concat(p.items.filter(x=>x.a)).filter(offerMatch).map(x=>Number(x.a)).filter(Boolean);
 const range=areas.length?unique([Math.min(...areas),Math.max(...areas)]).map(fmt).join('–')+' sq ft':'';
 const beds=bed?bed+' BHK':p.beds.length?unique([p.beds[0],p.beds.at(-1)]).join('–')+' BHK':'';
 const info=[beds,range,pr?'Listed '+pr:''].filter(Boolean).map(esc).join(' &nbsp; / &nbsp; ');
 const tally=[p.pl.length?p.pl.length+(p.pl.length===1?' plan':' plans'):'',p.ins.length?p.ins.length+(p.ins.length===1?' interior':' interiors'):''].filter(Boolean).join(' · ');
 return '<article class="tile"><button data-go="'+p.id+'"><div class="pics">'+(asset?pic(asset,drawing?'':'photo'):'<span class="empty">Source record</span>')+'</div><div class="copy"><div class="caption"><h3>'+esc(p.name)+'</h3><small>'+tally+'</small></div><div class="over">'+esc(p.loc)+(p.tours.length?' &nbsp; / &nbsp; Same home':p.filing?' &nbsp; / &nbsp; MahaRERA':'')+'</div></div><div class="price">'+(info||'View sources')+'</div></button><button class="star" data-save="'+p.id+'" aria-label="Save '+esc(p.name)+'" aria-pressed="'+saved.has(p.id)+'"><svg viewBox="0 0 24 24"><path d="M12 21 3.8 13C-3 5.8 6.2-.5 12 6 17.8-.5 27 5.8 20.2 13Z"/></svg></button></article>'
 }).join('')||'<div id="empty">'+(onlySaved&&!saved.size?'No saved projects yet. Select the heart on a project to save it.':'No matching records.')+'<button id="resetEmpty">Reset all</button></div>';
 if($('resetEmpty'))$('resetEmpty').onclick=resetFilters;
 $('next').hidden=list.length<=limit
}
$('next').onclick=()=>{limit+=24;render(false)};
$('grid').onclick=e=>{let b=e.target.closest('button');if(!b||!b.dataset.go&&!b.dataset.save)return;b.dataset.save?save(b.dataset.save):go(b.dataset.go)};
$('more').onclick=()=>{$('advanced').hidden=!$('advanced').hidden;render(false)};
$('fav').onclick=()=>{onlySaved=!onlySaved;render()};
$('info').onclick=()=>$('note').showModal();
function resetFilters(){
 for(const input of document.querySelectorAll('#search,.tools input'))input.value='';
 for(const select of document.querySelectorAll('.tools select,#sort'))select.selectedIndex=0;
 onlySaved=false;filterB='';$('advanced').hidden=true;
 if($('localBed'))$('localBed').selectedIndex=0;
 render();
 if(proj.open)detail();
 else window.scrollTo(0,0);
}
$('clear').onclick=resetFilters;
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();resetFilters()});
document.querySelectorAll('#search,.tools input,.tools select').forEach(x=>x.oninput=()=>render());
function go(id){if(location.hash==='#'+id)openProject();else location.hash=id}
function openProject(){
 if(view.open)view.close();cur=lookup(location.hash.slice(1));
 if(!cur){if(proj.open)proj.close();return}
 filterB=cur.beds.includes($('bed').value)?$('bed').value:'';
 let mode=$('kind').value;
 tab=(mode==='tour'||!mode)&&cur.tours.length?'Same home':cur.filing&&!filterB&&['','rera','official'].includes(mode)?'Drawings':mode==='Interior'?'Interiors':mode==='Floor'?'Floors':mode==='Site'?'Site':mode==='pdf'?'Sources':mode==='matched'&&cur.sets.length?(cur.tours.length?'Same home':'Together'):cur.pl.length?'Plans':cur.ins.length?'Interiors':cur.offers.length?'Areas & prices':'Sources';
 if(tab==='Same home'&&filterB&&!cur.tours.some(v=>v.b===filterB))tab='Plans';
 if(['Drawings','Floors','Site','Sources','Together'].includes(tab))filterB='';
 if(tab==='Plans'&&filterB&&!cur.pl.some(v=>v.b===filterB))tab=cur.ins.some(v=>v.b===filterB)?'Interiors':'Areas & prices';
 detail();if(!proj.open)proj.showModal();notice()
}
function closeProject(){history.replaceState(null,'',location.href.split('#')[0]);proj.close()}
window.onhashchange=openProject;proj.oncancel=e=>{e.preventDefault();closeProject()};
const flag=v=>(v.flag?'<small class="warn">Image metadata differs from listing. Confirm layout and area.</small>':'')+(v.reuse?'<small class="warn">Drawing shared across '+v.reuse+' records. Verify the tower.</small>':'');
const matches=v=>!filterB||v.b===filterB;
function detail(){
 let p=cur,items=p.items,counts={'Drawings':items.filter(v=>v.pdf).length,'Same home':p.tours.length,'Plans':p.pl.length,'Floors':p.pl.filter(x=>x.t==='Floor').length,'Site':items.filter(v=>v.t==='Site').length,'Interiors':p.ins.length,'Together':p.sets.some(resale)?unique(p.sets.map(x=>x.u)).length:0,'Areas & prices':p.costs.length+items.filter(i=>i.rooms&&!i.tour).length,'Sources':p.refs.length};
 proj.innerHTML='<div class="phead"><div class="panelhead"><div><div class="over">'+esc(p.loc)+'</div><h2>'+esc(p.name)+'</h2></div><div class="actions"><button class="btn" id="psave">'+(saved.has(p.id)?'♥ Saved':'♡ Save')+'</button><button class="close" id="pclose" aria-label="Close project">×</button></div></div><div class="tabs">'+Object.entries(counts).filter(([k,n])=>n||k==='Plans'||k==='Interiors'||k==='Areas & prices').map(([k,n])=>'<button class="'+(tab===k?'active':'')+'" data-tab="'+esc(k)+'">'+esc(k)+(n?' · '+n:'')+'</button>').join('')+(p.beds.length?'<select id="localBed" aria-label="Filter project by BHK"><option value="">All BHK</option>'+bedopts(p.beds)+'</select>':'')+'</div></div><div class="pbody" id="body"></div>';
 $('pclose').onclick=closeProject;$('psave').onclick=()=>save(p.id);
 proj.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;if(['Site','Floors','Together','Drawings','Same home'].includes(tab))filterB='';detail()});
 if($('localBed')){
  $('localBed').value=filterB;
  $('localBed').onchange=()=>{filterB=$('localBed').value;detail()};
  const btn=document.createElement('button');
  btn.id='localReset';btn.className='btn';btn.textContent='Reset BHK';btn.hidden=!filterB;
  btn.onclick=()=>{filterB='';detail()};
  $('psave').before(btn);
 }
 let out='',shown=[];
 if(tab==='Sources'){
 out='<h3>Source directory</h3><div class="sources">'+p.refs.map(([l,u])=>link(u,l)).join('')+'</div>';
 let sales=unique(p.items.filter(resale).map(x=>x.u));if(sales.length)out+='<div class="band"><h3>Flat listings</h3></div><div class="sources">'+sales.map(u=>link(u,'Listing '+u.split('/').at(-1))).join('')+'</div>'
 }else if(tab==='Areas & prices'){
 let rows=p.costs.concat(p.items.filter(v=>v.rooms&&!v.tour)).filter(matches);
 out='<p class="hint">Prices reflect the configuration or resale listing shown. Area definitions vary by source. “+” indicates a starting price. Taxes and other charges may apply.</p>';
 if(rows.length)out+='<div class="scroll"><table><thead><tr><th>Home / area</th><th>Published price</th><th>Source</th><th>View</th></tr></thead><tbody>'+rows.map(v=>{
 let i=p.items.findIndex(x=>x.u===v.u&&(resale(x)||x.l===v.l||x.tour===v.l&&plan(x)));return '<tr><td>'+esc(v.l)+'</td><td>'+esc(v.price||'Not quoted')+'</td><td>'+link(v.u,v.g)+'</td><td>'+(i>=0?'<button class="link" data-open="'+i+'">'+(resale(v)?'Listing':'Plan')+'</button>':'—')+'</td></tr>'}).join('')+'</tbody></table></div>';
 else out+='<p>No priced configurations for this selection. Consult Sources.</p>'
 }else{
 let types={Drawings:v=>v.pdf,'Same home':v=>v.tour,Plans:plan,Floors:v=>v.t==='Floor',Site:v=>v.t==='Site',Interiors:inside,Together:v=>p.sets.some(x=>x.u===v.u)}[tab];
 shown=items.filter(v=>types(v)&&matches(v));
 if(tab==='Same home')out+='<p class="hint">Each group shows one home. Select its plan and choose Compare under a room photo to view both side by side.</p>';
 if(tab==='Interiors'||tab==='Together')out+='<p class="hint">Each group comes from one tour, listing or gallery. Advertisers may show several units, example photos or renders. Open a photo to compare it with available plans.</p>';
 if(!shown.length)out+='<p>'+(filterB?'No images tagged with this BHK. Select All BHK for unclassified material.':'No verified images in this section. See Areas & prices and Sources.')+'</p>';
 const groups=new Map();
 for(let x of shown){let key=x.u.split('#page=')[0]+'|'+(tab==='Plans'||tab==='Drawings'?x.t:'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)}
 for(let group of groups.values()){
 let x=group[0],label=x.g+(x.tour?' · '+x.tour:resale(x)?' · '+x.desc+' · '+(x.price||'ask on request'):tab==='Drawings'?' · '+({Floor:'Residential floors',Unit:'Townhouses',Section:'Sections and service levels',Site:'Site layouts'})[x.t]:tab==='Plans'?' · '+(x.t==='Floor'?'Whole floors':'Units'):'');
 out+='<div class="band"><h3>'+esc(label)+'</h3>'+link(x.u,'Source')+'</div><div class="gallery">'+group.map(v=>'<button class="asset" data-open="'+items.indexOf(v)+'">'+pic(v,inside(v)?'photo':'')+'<div class="copy"><b>'+esc(v.l)+'</b>'+(v.pdf?'<small>Original PDF available</small>':'')+(v.rooms?'<small>'+v.rooms.length+' room measurements</small>':'')+(v.price&&!resale(v)?'<small>'+esc(v.price)+'</small>':'')+flag(v)+'</div></button>').join('')+'</div>'
 }
 }
 $('body').innerHTML=(p.note?'<p class="hint">'+esc(p.note)+'</p>':'')+out;
 $('body').onclick=e=>{let a=e.target.closest('[data-open]');if(a){let v=items[+a.dataset.open];sequence=shown.includes(v)?shown:items.filter(x=>x.u===v.u);show(v)}};
 proj.scrollTop=0;let act=proj.querySelector('.tabs .active');if(act)act.parentElement.scrollLeft=Math.max(0,act.offsetLeft-act.parentElement.offsetLeft-180);notice();
}
function pane(p,v){
 return '<div class="pane"><div class="stage">'+pic(v,'',false)+'</div><div class="foot"><b>'+esc(p.name)+' · '+esc(v.l)+'</b><small>'+esc([v.g,v.tour||v.desc,v.price].filter(Boolean).join(' · '))+'</small>'+flag(v)+(v.pdf?link(v.pdf,'Original PDF'):'')+link(v.f,'Full size')+link(v.u,'Source')+'</div></div>'
}
function related(v){
 let out='',photos=inside(v)?cur.pl:cur.ins;
 if(tab==='Same home')photos=photos.filter(x=>x.u===v.u);
 if(v.rooms)out+='<h3>Room dimensions</h3><table>'+v.rooms.map(([n,l,w,u])=>'<tr><td>'+esc(n)+'</td><td>'+esc(l+' × '+w+' '+u)+'</td></tr>').join('')+'</table>';
 if(v.tour)out='<p class="hint">'+esc(v.tour)+'</p>'+out;
 if(photos.length){
 let same=photos.filter(x=>x.u===v.u),bhk=photos.filter(x=>x.u!==v.u&&x.b&&x.b===v.b),other=photos.filter(x=>x.u!==v.u&&!bhk.includes(x));
 for(let [l,vs] of [[resale(v)?'Same listing · layout unconfirmed':v.tour?'Same home tour':'Same source',same],['Same BHK · other sources',bhk],['Other project references',other]]){
 if(!vs.length)continue;
 out+='<p><b>'+l+'</b></p><div class="related">'+vs.map(q=>'<button data-pair="'+cur.items.indexOf(q)+'">'+pic(q)+'Compare</button>').join('')+'</div>'
 }}
 return out||'<p>Choose Compare, then open another drawing or photo.</p>'
}
function show(v){
 selected=v;let dual=pinned&&pinned.v!==v;
 const opening=!view.open;
 view.innerHTML='<div class="vframe"><div class="vhead"><b>'+esc(cur.name)+' &nbsp; '+(sequence.indexOf(v)+1)+' / '+sequence.length+'</b><div class="vtools"><button id="prev" aria-label="Previous">←</button><button id="forward" aria-label="Next">→</button><button id="minus">−</button><button id="fit">Fit</button><button id="plus">＋</button><button id="pin">'+(pinned?'End comparison':'Compare')+'</button><button id="vclose" aria-label="Close viewer">×</button></div></div><div class="split '+(dual?'dual':'')+'">'+(dual?pane(pinned.p,pinned.v):'')+pane(cur,v)+(dual?'':'<aside>'+related(v)+'</aside>')+'</div><div class="strip">'+sequence.map((x,i)=>'<button data-index="'+i+'" class="'+(x===v?'sel':'')+'">'+pic(x)+'</button>').join('')+'</div></div>';
 if(opening)view.showModal();else $('vclose').focus({preventScroll:true});
 let stages=[...view.querySelectorAll('.stage')];
 for(let stage of stages){
 let x=0,y=0,z=1,drag=null,img=stage.firstChild;
 function apply(){img.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'}
 stage.zoom=f=>{z=f?Math.max(1,Math.min(10,z*f)):1;if(z===1)x=y=0;apply()};
 stage.onwheel=e=>{e.preventDefault();stage.zoom(e.deltaY<0?1.2:1/1.2)};
 stage.ondblclick=()=>stage.zoom(z===1?2:0);
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y]};
 stage.onpointermove=e=>{if(drag&&z>1){x=e.clientX-drag[0];y=e.clientY-drag[1];apply()}};
 stage.onlostpointercapture=stage.onpointerup=()=>drag=null;
 }
 for(let [id,f] of [['plus',1.4],['minus',1/1.4],['fit',0]])$(id).onclick=()=>stages.forEach(s=>s.zoom(f));
 $('pin').onclick=()=>{if(pinned){pinned=null;show(v)}else{pinned={p:cur,v};view.close();notice()}};
 $('prev').onclick=()=>step(-1);$('forward').onclick=()=>step(1);
 $('vclose').onclick=()=>{view.close();notice()};
 view.querySelectorAll('[data-index]').forEach(a=>a.onclick=()=>show(sequence[+a.dataset.index]));
 view.querySelectorAll('[data-pair]').forEach(a=>a.onclick=()=>{pinned={p:cur,v};let x=cur.items[+a.dataset.pair];sequence=cur.items.filter(i=>(inside(x)?inside(i):plan(i))&&(!x.tour||x.u===i.u));show(x)});
 let strip=view.querySelector('.strip');strip.scrollLeft=Math.max(0,strip.querySelector('.sel').offsetLeft-strip.clientWidth/2)
}
function notice(){
 $('compareNotice')?.remove();
 if(pinned){let btn=document.createElement('button');btn.id='compareNotice';btn.className='btn primary';btn.textContent='Compare with '+pinned.p.name+' · Clear ×';btn.onclick=()=>{pinned=null;notice()};(proj.open?proj.querySelector('.phead'):$('intro').firstElementChild).append(btn)}
}
function step(step){show(sequence[(sequence.indexOf(selected)+step+sequence.length)%sequence.length])}
view.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
view.onclose=notice;proj.onclose=notice;
for(let d of document.querySelectorAll('dialog'))d.onclick=e=>{if(e.target===d&&d!==proj)d.close()};
render();openProject();
