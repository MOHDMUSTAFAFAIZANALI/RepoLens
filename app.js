import {analyze, base, ext, language, impact, guide, report, summary} from './core.js';
import {sample} from './demo.js';
import {icon} from './icons.js';
import {loadGitHub, loadFolder} from './github.js';

const $=s=>document.querySelector(s);
const escape=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pages={map:'Architecture',files:'Files',chart:'Insights',book:'Guide'};
let project,nodes,stats,selected,page,controller,zoom,pan,filter,mode;
const number=n=>n.toLocaleString('en-US');
const active=()=>nodes.get(selected);
const index=p=>stats.all.indexOf(nodes.get(p));
const fileButton=p=>`<button class="file" data-select="${index(p)}" title="${escape(p)}">${badge(p)}<span>${escape(base(p))}</span>${icon('next')}</button>`;

function badge(p) {
  const suffix=ext(p);
  const type=['tsx','jsx','vue','svelte'].includes(suffix)?'view':
    /(^|\/)(data|api|services)\//i.test(p)?'data':
    ['ts','js','py','mjs','cjs'].includes(suffix)?'logic':'other';
  return `<i class="badge ${type}">${escape(suffix.toUpperCase().slice(0,4))}</i>`;
}
function status(message='',error=false) {
  $('#status').hidden=!message;
  $('#status').className=error?'error':'';
  $('#status').textContent=message;
}
function initialize(data) {
  project=data;
  nodes=analyze(data.files);
  stats=summary(nodes);
  selected=(stats.entry[0]||stats.hubs[0]).path;
  filter='';
  mode='map';
  $('#name').innerHTML=`${escape(data.name)} <small>${escape(data.scope)}</small>`;
  $('#metrics').innerHTML=[
    ['files',stats.all.length+' files'],['code',number(stats.lines)+' lines'],
    ['branch',stats.edges+' imports'],['layers',stats.languages.length+' languages']
  ].map(([name,label])=>`<span>${icon(name)}${label}</span>`).join('');
  status();
  navigate('map');
}
function navigate(view) {
  page=view;
  $('nav').innerHTML=Object.entries(pages).map(([id,label])=>
    `<button data-page="${id}" aria-pressed="${id===page}">${icon(id)}${label}</button>`).join('');
  if (page==='map') map();
  if (page==='files') files();
  if (page==='chart') insights();
  if (page==='book') showGuide();
}
function section(title,paths) {
  return `<div class="group"><h3>${title} <em>${paths.length}</em></h3>${paths.map(fileButton).join('')||'<p>None detected</p>'}</div>`;
}
function inspect() {
  const n=active();
  const affected=impact(nodes,n.path);
  const description=n.imports.length && !n.usedBy.length?'Entry candidate':
    n.usedBy.length>1?'Shared module':n.imports.length?'Imports other files':n.usedBy.length?'Leaf module':'Standalone file';
  $('aside').innerHTML=`<div class="asideTitle">${icon('focus')} File inspector</div>
    <div class="details"><h2>${badge(n.path)}${escape(base(n.path))}</h2>
    <code>${escape(n.path)}</code>
    <p>${description} · ${n.lines} lines</p>
    <button class="source" id="source">${icon('code')} View source</button></div>
    ${section('Imports',n.imports)}${section('Used by',n.usedBy)}
    <div class="group"><h3>Change impact <em>${affected.length}</em></h3>
    <p>${affected.length?'Direct and indirect dependents':'No other analyzed file imports this file.'}</p>
    ${affected.map(fileButton).join('')}</div>
    ${n.packages.length?`<div class="group"><h3>External references</h3><p>${escape(n.packages.join(', '))}</p></div>`:''}`;
}
function source() {
  const n=active();
  const url=project.sha?'https://github.com/'+project.name+'/blob/'+project.sha+'/'+n.path.split('/').map(encodeURIComponent).join('/'):'';
  dialog(n.path,`${url?`<a class="external" href="${escape(url)}" target="_blank" rel="noopener">Open on GitHub ↗</a>`:''}
    <pre>${escape(n.code)}</pre>`);
}
function dialog(name,content) {
  $('#dialogTitle').textContent=name;
  $('#body').innerHTML=content;
  $('#modal').showModal();
}
function layout() {
  const n=active();
  if (mode==='focus') return [n.usedBy.filter(p=>p!==selected),[selected],n.imports.filter(p=>!n.usedBy.includes(p)&&p!==selected)];
  const linked=stats.all.filter(x=>x.imports.length+x.usedBy.length);
  if (!linked.length) return [[],[selected],[]];
  const groups=[[],[],[]];
  const order=[...new Set([n,...linked])];
  for (const x of order) {
    const column=!x.usedBy.length?0:x.imports.length?1:2;
    if (groups[column].length<6) groups[column].push(x.path);
  }
  for (const group of groups) group.sort((a,b)=>index(a)-index(b));
  return groups;
}
function map() {
  $('#content').innerHTML=`<div class="workspace"><div class="canvas">
    <div class="toolbar"><button class="switch" id="mode">${icon('map')} ${mode==='map'?'Focus on file':'Show overview'}</button>
    <span id="count"></span></div>
    <div id="board"><div id="plane"></div></div>
    <div class="bottom"><div class="zoom">
      <button class="icon" data-zoom="-1" aria-label="Zoom out">${icon('minus')}</button>
      <output id="percent"></output><button class="icon" data-zoom="1" aria-label="Zoom in">${icon('plus')}</button>
      <button class="icon" data-zoom="0" aria-label="Fit map">${icon('fit')}</button>
    </div><span class="key"><i></i>Imports →</span></div>
    </div><aside></aside></div>`;
  draw(true);
  bindPan();
}
function draw(reset=false) {
  const groups=layout();
  const rows=Math.max(...groups.map(g=>g.length));
  const height=Math.max(340,rows*100);
  const positions=new Map();
  const width=730;
  const cols=groups.filter(g=>g.length);
  cols.forEach((group,i)=>group.forEach((p,j)=>{
    const x=cols.length===1?273:24+i*(width-232)/(cols.length-1);
    const y=height/2+(j-(group.length-1)/2)*100;
    positions.set(p,{x,y});
  }));
  const plane=$('#plane');
  plane.style.width=width+'px';
  plane.style.height=height+'px';
  let paths='',cards='';
  const adjacent=new Set([...active().imports,...active().usedBy]);
  for (const [p,{x,y}] of positions) {
    const n=nodes.get(p);
    for (const dest of n.imports) {
      if (!positions.has(dest)) continue;
      const b=positions.get(dest);
      const hot=p===selected||dest===selected;
      const route=b.x>x?`M${x+184} ${y} C${x+218} ${y}, ${b.x-34} ${b.y}, ${b.x-5} ${b.y}`:
        b.x===x?`M${x+184} ${y} C${x+231} ${y-20}, ${x+231} ${b.y+20}, ${x+189} ${b.y}`:
        `M${x} ${y} C${x-45} ${y+50}, ${b.x+219} ${b.y+50}, ${b.x+189} ${b.y}`;
      paths+=`<path d="${route}" fill="none" stroke="${hot?'#7058f6':'#a4a9bf'}" stroke-width="${hot?2.3:1.6}" marker-end="url(#${hot?'on':'off'})"/>`;
    }
    cards+=`<button class="node ${selected===p?'picked':adjacent.has(p)?'adjacent':''}" data-select="${index(p)}"
      title="${escape(p)}" style="left:${x}px;top:${y-31}px">${badge(p)}
      <span>${escape(base(p))}<small>${escape(p.includes('/')?p.slice(0,p.lastIndexOf('/')):'root')}</small></span></button>`;
  }
  plane.innerHTML=`<svg width="${width}" height="${height}" style="overflow:visible" aria-hidden="true"><defs>
    ${['on','off'].map(id=>`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${id==='on'?'#7058f6':'#a4a9bf'}"/></marker>`).join('')}
    </defs>${paths}</svg>${cards}`;
  $('#count').textContent=positions.size+' / '+nodes.size+' files shown';
  if (!stats.edges) $('#count').textContent='No resolved imports · Browse Files';
  if (reset) fit();
  inspect();
}
function fit() {
  const board=$('#board'),plane=$('#plane');
  zoom=Math.min(1.35,board.clientWidth/plane.offsetWidth,(board.clientHeight-10)/plane.offsetHeight);
  pan=[0,0];
  transform();
}
function transform() {
  $('#plane').style.transform=`translate(-50%,-50%) translate(${pan[0]}px,${pan[1]}px) scale(${zoom})`;
  $('#percent').textContent=Math.round(zoom*100)+'%';
}
function bindPan() {
  const el=$('#board');
  let origin;
  el.onpointerdown=e=>{
    if (e.target.closest('button')) return;
    el.setPointerCapture(e.pointerId);
    origin=[e.clientX-pan[0],e.clientY-pan[1]];
  };
  el.onpointermove=e=>{
    if (!origin) return;
    pan=[e.clientX-origin[0],e.clientY-origin[1]];
    transform();
  };
  el.onlostpointercapture=()=>{origin=null;};
}
function files() {
  $('#content').innerHTML=`<div class="workspace"><div class="listing">
    <label class="input">${icon('search')}<input id="search" type="search" placeholder="Search paths or code" aria-label="Search paths or code"></label>
    <div id="results"></div></div><aside></aside></div>`;
  $('#search').value=filter;
  $('#search').oninput=e=>{filter=e.target.value;results();};
  results();
  inspect();
}
function results() {
  const query=filter.toLowerCase().trim();
  const matches=stats.all.filter(n=>n.path.toLowerCase().includes(query)||n.code.toLowerCase().includes(query));
  $('#results').innerHTML=matches.map(n=>`<button class="row ${selected===n.path?'current':''}" data-select="${index(n.path)}">
    ${badge(n.path)}<span>${escape(n.path)}</span><small>${n.lines} lines</small></button>`).join('')||'<p>No matches. Try a different path or symbol.</p>';
}
function insights() {
  const list=(key,title,unit)=>`<article><h2>${title}</h2>${stats[key].slice(0,6).map(n=>`<div class="stat">${fileButton(n.path)}<small>${key==='complex'?n.branches:n.usedBy.length} ${unit}</small></div>`).join('')}</article>`;
  $('#content').innerHTML=`<div class="grid">
    ${list('hubs','Most imported','importers')}${list('complex','Complexity estimate','branch markers')}
    <article><h2>Languages by file</h2>${stats.languages.map(([l,n])=>`<p>${escape(l)} · ${n}</p><meter min="0" max="${nodes.size}" value="${n}"></meter>`).join('')}</article>
    <article><h2>External references</h2><p>${escape(stats.packages.join(', ')||'None detected')}</p>
    <p>Includes built-ins and unresolved package aliases. Branch markers count common decision keywords and boolean operators, including possible matches in comments or strings.</p></article></div>`;
}
function showGuide() {
  $('#content').innerHTML=`<div class="grid">${guide(nodes).map(([title,lines])=>`<article><h2>${title}</h2><ol>${lines.map(l=>`<li>${escape(l)}</li>`).join('')}</ol></article>`).join('')}
    <article><h2>Ask about this repository</h2><p>Export the Markdown guide and attach it to your preferred AI assistant, or use the optional local AI command in the <a href="https://github.com/MOHDMUSTAFAFAIZANALI/RepoLens#local-questions" target="_blank" rel="noopener">RepoLens README</a>.</p><p>Review file names and dependencies before sharing a guide.</p></article></div>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if (!button) return;
  const {page:view,select,zoom:z}=button.dataset;
  if (view) navigate(view);
  if (select!==undefined) {
    selected=stats.all[Number(select)].path;
    if (page==='map') draw(mode==='focus');
    else if (page==='files') {results();inspect();}
    else {mode='focus';navigate('map');}
    $('aside').scrollTop=0;
    if (window.innerWidth<820) $('aside').scrollIntoView({block:'nearest'});
  }
  if (z!==undefined) {
    if (z==='0') fit();
    else { zoom=Math.max(.08,Math.min(4,zoom*1.25**Number(z)));transform(); }
  }
  if (button.id==='mode') {mode=mode==='map'?'focus':'map';map();}
  if (button.id==='source') source();
});
$('#close').onclick=()=>$('#modal').close();
$('#about').onclick=()=>dialog('How RepoLens works',`<article>
  <h2>Follow an import</h2><p>Arrows point from a file to a dependency. Select any file to see its importers. Focus on a file to see its neighbors. Drag the background to pan. The overview shows up to six files per column.</p>
  <h2>Scope and privacy</h2><p>Public URLs query GitHub directly for up to 60 eligible files at HEAD. Open folder reads up to 300 files in this browser. Files over 160 KB and common build or dependency folders are skipped. No project code is executed.</p>
  <h2>Reading the results</h2><p>Static pattern matching covers common JavaScript, TypeScript and Python imports and some HTML and CSS links. Dynamic paths, aliases and skipped files can leave gaps. Lines exclude blanks. Inspect the source to verify results.</p></article>`);
$('#download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([report(nodes,project.name,project.scope)],{type:'text/markdown'}));
  a.download='RepoLens-'+project.name.replace(/[^\w.-]+/g,'-')+'.md';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
async function openProject(load) {
  controller?.abort();
  controller=new AbortController();
  const signal=controller.signal;
  status('Reading project files…');
  $('#go').textContent='Cancel';
  try {
    const data=await load(signal);
    if (!signal.aborted) initialize(data);
  } catch (error) {
    if (!signal.aborted) status(error.message,true);
  } finally {
    if (controller?.signal===signal) {
      controller=null;
      $('#go').innerHTML='Analyze '+icon('arrow');
    }
  }
}
$('#analyzer').onsubmit=e=>{
  e.preventDefault();
  if (controller) {controller.abort();status('Canceled.');return;}
  openProject(signal=>loadGitHub($('#repo').value,signal,(i,n)=>{
    if (!signal.aborted) status('Analyzing files · '+i+' / '+n);
  }));
};
$('#folder').onclick=()=>$('#local').click();
$('#local').onchange=e=>{
  const list=Array.from(e.target.files);
  e.target.value='';
  if (list.length) {$('#repo').value='';openProject(()=>loadFolder(list));}
};
$('#reset').onclick=()=>{controller?.abort();$('#repo').value='';initialize(sample);};
window.addEventListener('resize',()=>{if (page==='map') fit();});
initialize(sample);
