export const extensions = ['js','ts','jsx','tsx','mjs','cjs','mts','cts','py','json','css','html','md','go','rs','java','rb','php','vue','svelte','yaml','yml','toml','sh','cpp','c','h','cs'];
const names = {js:'JavaScript',ts:'TypeScript',tsx:'TypeScript',jsx:'JavaScript',mjs:'JavaScript',cjs:'JavaScript',py:'Python',md:'Markdown',rs:'Rust',rb:'Ruby',cs:'C#',cpp:'C++',sh:'Shell'};
export const ext = p => p.split('.').pop().toLowerCase();
export const base = p => p.split('/').pop();
export const language = p => names[ext(p)] || ext(p).toUpperCase();
export function eligible(p, size=0) {
  return size <= 160000 && extensions.includes(ext(p)) &&
    !/(^|\/)(\.git|node_modules|dist|vendor|coverage|build|__pycache__|\.venv|\.next|target|\.env[^/]*)(\/|$)|(?:package-lock\.json|\.min\.js|\.min\.css|\.lock\.json)$/.test(p);
}
function priority(p) {
  if (/^(package\.json|readme\.md|contributing\.md|pyproject\.toml)$/i.test(p)) return 0;
  if (/(^|\/)(main|app|index|server|cli|__init__)\./i.test(p)) return 1;
  if (/\.(?:[cm]?[jt]sx?|py)$/.test(p)) return 2;
  return 3;
}
export function rank(a,b) {
  return priority(a)-priority(b) || a.split('/').length-b.split('/').length || a.localeCompare(b);
}
function join(dir, spec) {
  const stack = [...dir];
  for (const part of spec.split('/')) {
    if (part === '..') { if (!stack.length) return null; stack.pop(); }
    else if (part && part !== '.') stack.push(part);
  }
  return stack.join('/');
}
function references(path, code, paths) {
  const dir = path.split('/').slice(0,-1);
  const links = new Set(), packages = new Set();
  function resolve(stem, suffixes) {
    if (stem === null) return false;
    const target = suffixes.map(s=>stem+s).find(p=>paths.has(p));
    if (target) links.add(target);
    return !!target;
  }
  if (path.endsWith('.py')) {
    for (const m of code.matchAll(/^\s*(?:from\s+([.\w]+)\s+import\s+([\w*]+)|import\s+([\w.]+))/gm)) {
      const mod = m[1] || m[3], dots = mod.match(/^\.+/)?.[0].length || 0;
      const prefix = dots ? dir.slice(0, Math.max(0,dir.length-dots+1)) : [];
      const stem = [...prefix,...mod.slice(dots).split('.').filter(Boolean)].join('/');
      const suffix = ['.py','/__init__.py'];
      if (m[2] && resolve([stem,m[2]].filter(Boolean).join('/'),suffix)) continue;
      if (!resolve(stem,suffix) && !dots) packages.add(mod.split('.')[0]);
    }
  } else if (/\.(?:[cm]?[jt]sx?|vue|svelte|css|html)$/i.test(path)) {
    const clean = code.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
    const re = /\b(?:import\s*(?:\(\s*)?|require\s*\(\s*|from\s+|(?:src|href)\s*=\s*)['"]([^'"\r\n]+)['"]/g;
    for (const [,raw] of clean.matchAll(re)) {
      const spec = raw.split(/[?#]/)[0];
      if (/^(https?:|data:|\/\/)/.test(spec)) continue;
      if (!spec.startsWith('.') && !spec.startsWith('/') && !/\.(html|css)$/.test(path)) {
        packages.add(spec.split('/').slice(0,spec.startsWith('@')?2:1).join('/'));
        continue;
      }
      const stem = join(spec.startsWith('/')?[]:dir,spec);
      const suffix = ['.js','.ts','.tsx','.jsx','.mjs','.cjs','.json','.vue','.svelte'];
      if (!resolve(stem,['',...suffix,...suffix.map(s=>'/index'+s)]) && stem?.endsWith('.js')) {
        resolve(stem.slice(0,-3),['.ts','.tsx']);
      }
    }
  }
  return {imports:[...links], packages:[...packages]};
}
export function analyze(files) {
  const paths = new Set(Object.keys(files));
  const nodes = new Map();
  for (const path of paths) {
    const code=files[path];
    const lines = code.split(/\r?\n/).filter(l=>l.trim()).length;
    const branches = (code.match(/\b(if|elif|case|for|while|catch|except)\b|&&|\|\|/g)||[]).length;
    nodes.set(path,{path,code,lines,branches,usedBy:[],...references(path,code,paths)});
  }
  for (const n of nodes.values()) for (const target of n.imports) nodes.get(target).usedBy.push(n.path);
  return nodes;
}
export function impact(nodes,path) {
  const seen = new Set([path]), queue = [path];
  for (const current of queue) for (const ref of nodes.get(current).usedBy) {
    if (!seen.has(ref)) {seen.add(ref); queue.push(ref);}
  }
  return queue.slice(1);
}
export function summary(nodes) {
  const all = [...nodes.values()];
  const packages = new Set(all.flatMap(n=>n.packages));
  const languages = new Map();
  for (const n of all) languages.set(language(n.path),(languages.get(language(n.path))||0)+1);
  const entry = all.filter(n=>!n.usedBy.length && n.imports.length).sort((a,b)=>b.imports.length-a.imports.length);
  const hubs = all.toSorted((a,b)=>b.usedBy.length-a.usedBy.length);
  const complex = all.toSorted((a,b)=>b.branches-a.branches);
  return {all,packages:[...packages].sort(),languages:[...languages].sort((a,b)=>b[1]-a[1]),entry,hubs,complex,
    lines:all.reduce((s,n)=>s+n.lines,0),edges:all.reduce((s,n)=>s+n.imports.length,0)};
}
export function guide(nodes,name,scope) {
  const s=summary(nodes), steps=[];
  const pkg=nodes.get('package.json');
  if (pkg) {
    steps.push('Review package.json and check the required Node.js version.');
    try {
      const {scripts={},packageManager='npm'}=JSON.parse(pkg.code);
      const pm=['pnpm','yarn','bun','npm'].find(p=>packageManager.split('@')[0]===p)||'npm';
      steps.push(pm+' install');
      for (const k of ['dev','start','test','build']) if (typeof scripts?.[k]==='string') steps.push(pm+' run '+k);
    } catch { steps.push('Check package.json manually. The manifest could not be parsed.'); }
  }
  if (s.languages.some(([l])=>l==='Python')) steps.push('Create a virtual environment with python -m venv .venv and review project dependencies.');
  if (nodes.has('pyproject.toml')) steps.push('Read pyproject.toml for Python version and build settings.');
  if (nodes.has('README.md')) steps.push('Check README.md for environment variables and setup instructions.');
  if (!steps.length) steps.push('No recognized root manifest in this sample. Look for setup notes in the full repository.');
  const start = (s.entry.length?s.entry:s.hubs).slice(0,5).map(n=>n.path+' → '+(n.imports.join(', ')||'no resolved local imports'));
  const advice=['Review scripts before running commands from an unfamiliar repository.',
    nodes.has('CONTRIBUTING.md')?'Read CONTRIBUTING.md before choosing a change.':'Check the issue tracker and contribution guidelines.',
    'Trace the affected imports and run relevant tests before opening a pull request.'];
  return [['Get started',steps],['Where to begin reading',start],['Before contributing',advice]];
}
export function report(nodes,name,scope) {
  const s=summary(nodes);
  const safe=x=>String(x).replace(/[\r\n]/g,' ').replace(/[\\\x60*_{}[\]()<>!#|]/g,'\\$&');
  return ['# '+safe(name),safe(scope),s.all.length+' files · '+s.lines+' nonblank lines · '+s.edges+' resolved imports',
    ...guide(nodes,name,scope).flatMap(([h,items])=>['## '+h,items.map(x=>'- '+safe(x)).join('\n')]),
    '## Referenced packages',s.packages.map(safe).join(', ')||'None detected',
    '## File map','Branch counts are lexical estimates. Only resolved imports in the analyzed files are shown.',
    ...s.all.map(n=>'### '+safe(n.path)+'\n'+n.lines+' lines, '+n.branches+' branch markers\n\nImports: '+(n.imports.map(safe).join(', ')||'—')+'\n\nUsed by: '+(n.usedBy.map(safe).join(', ')||'—'))
  ].join('\n\n')+'\n';
}
