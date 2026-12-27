import {eligible,rank} from './core.js';

export function repository(input) {
  const match = input.trim().match(/^(?:https:\/\/github\.com\/)?([a-z\d][a-z\d-]{0,38})\/([\w.-]{1,104})\/?$/i);
  if (!match || !/[\w-]/.test(match[2].replace(/\.git$/i,''))) {
    throw new Error('Enter a public GitHub URL or owner/repository, for example sindresorhus/slugify.');
  }
  return match[1]+'/'+match[2].replace(/\.git$/i,'');
}
async function request(url,signal) {
  const controller=new AbortController();
  const stop=()=>controller.abort();
  if (signal.aborted) stop();
  signal.addEventListener('abort',stop);
  const timeout=setTimeout(stop,14000);
  try {
    const res=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if (!res.ok) {
      if (res.status===404) throw Error('Repository unavailable. Check the spelling and make sure it is public.');
      if ([403,429].includes(res.status)) throw Error('GitHub limited this request. Try again later or open a local folder.');
      throw Error('GitHub returned '+res.status+'. Try again or choose another repository.');
    }
    return await res.text();
  } catch (error) {
    if (controller.signal.aborted) throw Error('Request timed out. Check your connection or open a local folder.');
    if (error instanceof TypeError) throw Error('Could not reach GitHub. Check your connection or open a local folder.');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort',stop);
  }
}
export async function loadGitHub(input,signal,progress) {
  const name=repository(input);
  const api='https://api.github.com/repos/'+name;
  const revision=JSON.parse(await request(api+'/commits/HEAD?per_page=1',signal));
  const sha=revision.sha;
  if (!/^[a-f0-9]{40,64}$/i.test(sha)) throw Error('No readable commit found.');
  const tree=JSON.parse(await request(api+'/git/trees/'+sha+'?recursive=1',signal));
  const paths=tree.tree.filter(f=>f.type==='blob' && f.mode!=='120000' && eligible(f.path,f.size))
    .map(f=>f.path).sort(rank);
  if (!paths.length) throw Error('No supported source or documentation files found.');
  const batch=paths.slice(0,60);
  let index=0,done=0;
  const loaded=new Map();
  async function worker() {
    while (!signal.aborted && index<batch.length) {
      const p=batch[index++];
      const url='https://raw.githubusercontent.com/'+name+'/'+sha+'/'+p.split('/').map(encodeURIComponent).join('/');
      try {
        const text=await request(url,signal);
        if (text.length<=160000 && !text.includes('\0')) loaded.set(p,text);
      } catch { /* Unavailable files are excluded from the coverage count. */ }
      progress(++done,batch.length);
    }
  }
  await Promise.all(Array.from({length:5},worker));
  if (!loaded.size) throw Error('No files could be read from GitHub. Try again or open a local copy.');
  return {name,files:Object.fromEntries(batch.filter(p=>loaded.has(p)).map(p=>[p,loaded.get(p)])),
    sha,scope:loaded.size+' of '+paths.length+' eligible files'+(tree.truncated?' (partial tree)':'')+' · '+sha.slice(0,7)};
}
export async function loadFolder(list) {
  const folder=list[0]?.webkitRelativePath?.split('/')[0]||'Local files';
  const entries=list.map(f=>[f.webkitRelativePath?.split('/').slice(1).join('/')||f.name,f])
    .filter(([p,f])=>eligible(p,f.size)).sort(([a],[b])=>rank(a,b));
  const files=[];
  for (const [path,file] of entries.slice(0,300)) {
    const code=await file.text();
    if (!code.includes('\0')) files.push([path,code]);
  }
  if (!files.length) throw Error('No supported text files under 160 KB found in this folder.');
  return {name:folder,files:Object.fromEntries(files),scope:files.length+' of '+entries.length+' eligible files · Local only'};
}
