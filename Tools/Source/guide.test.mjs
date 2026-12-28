// Exercise the setup guide in a minimal document model with a mock clipboard.
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=key=>fs.readFileSync(new URL('../'+key,import.meta.url),'utf8');
const html=read('START-HERE.html'), [body,code]=html.split('<script>');
function element(dataset={}){return {dataset,children:[],setAttribute(k,v){this[k]=v},append(...kids){this.children.push(...kids)},querySelector(){return null},select(){},remove(){}}}
function mount(fallback=false){
 let copied;
 const sections=[...body.matchAll(/<section data-name="([^"]+)"/g)].map(m=>element({name:m[1]}));
 const tools=[...body.matchAll(/<div data-copy="([^"]+)" data-label="([^"]+)" data-note="([^"]+)"/g)].map(m=>element({copy:m[1],label:m[2],note:m[3]}));
 const ids=Object.fromEntries(['#jump','#audit','#clear','#kind','#report','#export','nav','#next','#progress','#msg','#rows'].map(k=>[k,element()]));
 const document={createElement:()=>element(),querySelector:k=>ids[k],querySelectorAll:k=>({'section':sections,'nav button':ids.nav.children,'.manual':[element(),element()],'[data-copy]':tools})[k],execCommand:()=>false};
 const navigator=fallback?{}:{clipboard:{writeText:async v=>{copied=v}}};
 vm.runInNewContext(code.split('</script>')[0],{document,navigator,window:{scrollTo(){}},setTimeout(){},clearTimeout(){}});
 return {tools,ids,sections,value:()=>copied};
}
test('Guide moves between five steps and each copy button supplies the exact corresponding file',async()=>{
 const {tools,ids,sections,value}=mount();assert.equal(tools.length,7);
 for(let i=0;i<5;i++){assert.equal(sections.findIndex(s=>!s.hidden),i);ids['#next'].onclick()}
 assert.equal(sections[0].hidden,false);
 for(const tool of tools){await tool.children[1].onclick();assert.equal(value(),read(tool.dataset.copy))}
});
test('When browser clipboard access is unavailable, guide leaves selectable text',async()=>{
 for(const t of mount(true).tools){await t.children[1].onclick();assert.equal(t.children[2].value,read(t.dataset.copy))}
});

test('Round-trip checker identifies missing functions and startup wires',()=>{
 const {ids}=mount();
 ids['#kind'].value='Preview/Graph.txt';ids['#export'].value=read('Preview/Graph.txt');
 ids['#audit'].onclick();assert.match(ids['#report'].textContent,/Expected nodes found/);
 ids['#export'].value=ids['#export'].value.replace('MemberName="SetDotSize"','MemberName="Broken"').replace(/(PinName="execute".*?)LinkedTo=\(.*?\)/,'$1');
 ids['#audit'].onclick();assert.match(ids['#report'].textContent,/Missing 1 × CallFunction SetDotSize/);
 assert.match(ids['#report'].textContent,/Connect START/);
 ids['#clear'].onclick();assert.equal(ids['#export'].value,'');
});

test('The checker flags missing widget tick and missing swatches for both preview variants',()=>{
 const {ids}=mount();
 for(const key of ['Preview/Graph.txt','Preview/Flat.txt']){
   ids['#kind'].value=key;ids['#export'].value=read(key);ids['#audit'].onclick();
   assert.match(ids['#report'].textContent,/Expected nodes found/);
   ids['#export'].value=read(key).replaceAll('MemberName="Tick"','MemberName="OldTick"').replaceAll('MemberName="ECChip4"','MemberName="OldChip"');
   ids['#audit'].onclick();const msg=ids['#report'].textContent;
   assert.match(msg,/Verify Event Tick/);assert.match(msg,/VariableGet ECChip4/);
 }
});
test('Checker flags a skipped Destruct override and the removed spread button',()=>{
 const {ids}=mount();
 ids['#kind'].value='Preview/Graph.txt';
 ids['#export'].value=read('Preview/Graph.txt').replaceAll('MemberName="Destruct"','MemberName="OtherEvent"');
 ids['#audit'].onclick();assert.match(ids['#report'].textContent,/Verify Event Destruct/);
 ids['#kind'].value='Live/Graph.txt';
 ids['#export'].value=read('Live/Graph.txt').replace('MemberName="ECClose"','MemberName="ECSample"');
 ids['#audit'].onclick();assert.match(ids['#report'].textContent,/Remove the old Capture spread logic/);
});

test('0.4.1 shortcut jumps directly to the one changed widget and warns about the old collapsed hex field',()=>{
 const {ids,sections}=mount();
 ids['#jump'].onclick();assert.equal(sections.findIndex(s=>!s.hidden),2);
 for(const kind of ['Preview/Graph.txt','Preview/Flat.txt']){
  const graph=read(kind);
  const before=graph.indexOf('NodeComment="Keep the hex field editable"');assert(before>0);
  const bad=graph.slice(0,before)+graph.slice(before).replace('DefaultValue="Visible"','DefaultValue="Collapsed"');
  ids['#kind'].value=kind;ids['#export'].value=bad;ids['#audit'].onclick();
  assert.match(ids['#report'].textContent,/ETB_Hex is Visible/);
 }
});
