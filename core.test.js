import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,impact,summary,eligible,guide,report} from './core.js';
import {loadFolder,loadGitHub,repository} from './github.js';
import {sample} from './demo.js';

test('accepts clean GitHub links and rejects unrelated hosts or paths',()=>{
  assert.equal(repository('https://github.com/org/test.git/'),'org/test');
  assert.equal(repository('org/repo'),'org/repo');
  for (const v of ['https://github.com.example.org/a/b','org/..','a/b/tree/main','../bad','https://example.org/x/y','a/b?x']) {
    assert.throws(()=>repository(v));
  }
});
test('deduplicates imports and resolves an index module',()=>{
  const nodes=analyze({'a/main.ts':"import './lib';\nimport './lib';\nimport '@org/pkg/types';",'a/lib/index.ts':''});
  assert.deepEqual(nodes.get('a/main.ts').imports,['a/lib/index.ts']);
  assert.deepEqual(nodes.get('a/main.ts').packages,['@org/pkg']);
});
test('skips line comments and resolves require and dynamic import literals',()=>{
  const nodes=analyze({'a.js':"// import './x';\nrequire('./b'); import('./c');",'b.js':'','c.js':'','x.js':''});
  assert.deepEqual(nodes.get('a.js').imports,['b.js','c.js']);
});
test('handles cycles without counting the origin',()=>{
  const nodes=analyze({'x.js':"import './y'",'y.js':"import './x'",'z.js':"import './x'; import './y'"});
  assert.deepEqual(impact(nodes,'x.js'),['y.js','z.js']);
});
test('resolves relative Python modules and absolute imports',()=>{
  const nodes=analyze({'lib/a.py':'from . import b\nfrom ..utils import run\nimport os','lib/b.py':'','utils.py':''});
  assert.deepEqual(nodes.get('lib/a.py').imports,['lib/b.py','utils.py']);
  assert.deepEqual(nodes.get('lib/a.py').packages,['os']);
});
test('sample exposes transitive change impact',()=>{
  const nodes=analyze(sample.files);
  assert.equal(summary(nodes).edges,9);
  assert.deepEqual(impact(nodes,'src/lib/money.ts'),['src/views/Catalog.tsx','src/views/Cart.tsx','src/App.tsx']);
});
test('reports escape markup and exclude raw source',()=>{
  const text=report(analyze({'<x>.js':'const privateValue = 42;'}),'sample','local');
  assert.ok(!text.includes('<x>') && !text.includes('privateValue'));
});
test('guides handle an invalid manifest',()=>{
  assert.match(JSON.stringify(guide(analyze({'package.json':'not json'}))),/could not be parsed/);
});
test('ignores build artifacts, environment files and oversized files',()=>{
  for (const p of ['node_modules/x.js','lib/dist/app.ts','app.min.js','.env.json','a/.git/config.json']) assert.ok(!eligible(p));
  assert.ok(!eligible('x.py',160001));
});
test('folder selection preserves relative paths and skips binary data',async()=>{
  const files=['app.js','lib/a.ts','b.js'].map((p,i)=>({webkitRelativePath:'project/'+p,size:10,text:async()=>i===2?'\0':'ok'}));
  const result=await loadFolder(files);
  assert.deepEqual(Object.keys(result.files),['app.js','lib/a.ts']);
});
test('public reader pins raw source to the commit, reports missing files',async t=>{
  const sha='a'.repeat(40);
  t.mock.method(globalThis,'fetch',async url=>{
    if (url.includes('/commits/HEAD')) return Response.json({sha});
    if (url.includes('/git/trees/'+sha)) return Response.json({tree:['a b.js','c.js'].map(path=>({path,type:'blob',size:5}))});
    if (url.endsWith(sha+'/a%20b.js')) return new Response('hello');
    return new Response(null,{status:404});
  });
  const data=await loadGitHub('owner/repo',new AbortController().signal,()=>{});
  assert.equal(data.files['a b.js'],'hello');
  assert.match(data.scope,/1 of 2/);
});
test('rate limit shows recovery guidance',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403}));
  await assert.rejects(loadGitHub('owner/repo',new AbortController().signal,()=>{}),/local folder/);
});
