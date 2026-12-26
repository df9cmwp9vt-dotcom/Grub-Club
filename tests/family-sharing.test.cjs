// Run: node --test tests/family-sharing.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const ctx=vm.createContext({});
for(const file of ['recipes.js','kitchen.js']) vm.runInContext(read(file),ctx,{filename:file});
const app=read('app.js');
const start=app.indexOf('function familyRows('),end=app.indexOf('function familyPanel(');
assert.ok(start>=0&&end>start,'Family data function boundaries must exist');
vm.runInContext("const state={id:3,n:2,ingredients:['rice'],plan:{[dateKey(dates()[0])]:{id:3,n:2},[dateKey(dates()[1])]:{id:8,n:1}},shopping:[{name:'rice',parts:{week:'225 g dry'},done:true},{name:'onion',parts:{week:'1'},done:false}]};"+app.slice(start,end),ctx);
test("recipe all",()=>assert.equal(vm.runInContext("familyRows('recipe',true).find(([k])=>k==='rice')[1]",ctx),"150 g dry"));
test("recipe missing",()=>assert.equal(vm.runInContext("familyRows('recipe',false).some(([k])=>k==='rice')",ctx),false));
test("week all",()=>assert.equal(vm.runInContext("familyRows('week',true).find(([k])=>k==='rice')[1]",ctx),"225 g dry"));
test("week missing",()=>assert.equal(vm.runInContext("familyRows('week',false).some(([k])=>k==='rice')",ctx),false));
test("shopping all",()=>assert.equal(vm.runInContext("familyRows('shopping',true).length",ctx),2));
test("shopping missing",()=>assert.equal(vm.runInContext("familyRows('shopping',false).map(([k])=>k).join(',')",ctx),"onion"));

const sendStart=app.indexOf(" if('familySend' in d||'familyCopy' in d)");
const sendEnd=app.indexOf(" if('delivery' in d)",sendStart);
assert.ok(sendStart>=0&&sendEnd>sendStart,'Family send handler boundaries must exist');
const sendBranch=app.slice(sendStart,sendEnd);
const payload='Quick Plates\n150 g rice & onion';
for(const [mode,expected] of [
 ['native',['share']],['cancel',['share']],['reject',['share','copy','say']],
 ['absent',['copy','say']],['denied',['copy','prompt']],['copy',['copy','say']]
]){
 test('Family share fallback: '+mode,async()=>{
  const calls=[];
  const navigator={clipboard:{writeText:async text=>{assert.equal(text,payload);calls.push('copy');if(mode==='denied')throw Error('denied')}}};
  if(!['absent','denied'].includes(mode))navigator.share=async data=>{
   assert.equal(data.title,'Quick Plates shopping list');assert.equal(data.text,payload);calls.push('share');
   if(mode==='cancel')throw Object.assign(Error('cancel'),{name:'AbortError'});
   if(mode==='reject')throw Error('unavailable');
  };
  const window={prompt:(label,text)=>{assert.equal(text,payload);calls.push('prompt')}};
  const say=()=>calls.push('say');
  const d=mode==='copy'?{familyCopy:payload}:{familySend:payload};
  await vm.runInNewContext('(async()=>{'+sendBranch+'})()',{navigator,window,say,d});
  assert.deepEqual(calls,expected);
 });
}
