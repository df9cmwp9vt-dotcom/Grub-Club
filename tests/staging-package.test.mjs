import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,existsSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('offline staging inventory and rejected manifests',()=>{
 const fixture=mkdtempSync(join(tmpdir(),'qp-manifest-'));
 let out;
 try {
  const manifest=join(fixture,'images.json');
  const run=(images)=>{
   writeFileSync(manifest,JSON.stringify(images));
   return spawnSync(process.execPath,['tools/package-staging.mjs','https://example.invalid/',manifest],{encoding:'utf8'});
  };
  const good=run([]);
  out=good.stdout.match(/Offline staging directory: (.*?); /)?.[1];
  assert.equal(good.status,0,good.stderr);
  assert.ok(out);
  const pages=readdirSync(join(out,'recipe'));
  assert.equal(pages.length,201);
  assert.equal(pages.filter(p=>/^\d+\.html$/.test(p)).length,200);
  for(const p of ['sw.js','app.js','recipes.js','kitchen.js','manifest.webmanifest','index.html','sitemap.xml']) assert.ok(existsSync(join(out,p)),p);
  for(const p of ['backend-draft','LAUNCH_READINESS.md','.github','tools','tests']) assert.equal(existsSync(join(out,p)),false,p);
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/https:\/\/example\.invalid\/quick-plates-share\.png/);
  const sitemap=readFileSync(join(out,'sitemap.xml'),'utf8');
  for(const p of pages) assert.ok(sitemap.includes('https://example.invalid/recipe/'+p),p);
  for(const bad of [['../recipes.js'],['images/../app.js'],['images/nonexistent-test-fixture-87263.jpg']]) assert.notEqual(run(bad).status,0);
 } finally {
  if(out) rmSync(out,{recursive:true,force:true});
  rmSync(fixture,{recursive:true,force:true});
 }
});
