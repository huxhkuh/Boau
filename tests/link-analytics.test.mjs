import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const script = readFileSync(new URL('../assets/js/link-analytics.js',import.meta.url),'utf8');
function runtime(url='https://boau.click/projects.html?private=x') {
 const location=new URL(url), calls=[], listeners=new Map();
 const window={location,gtag:(...a)=>calls.push(a)};
 const document={addEventListener:(type,fn)=>listeners.set(type,fn)};
 const context={window,document,URL};
 runInNewContext(script,context);
 function click(href, type='click', button=0, isTrusted=true) {
  listeners.get(type)?.({type,button,isTrusted,target:{closest:()=>({href:new URL(href,url).href,hasAttribute:()=>false})}});
 }
 return {calls,click,context,listeners};
}
test('contact, navigation, portfolio; no query/fragment leakage',()=>{
 const r=runtime(); r.click('/#contact'); r.click('/about.html?email=private'); r.click('https://pointpt.com/private?token=secret');
 assert.deepEqual(r.calls.map(c=>c[2].link_kind),['contact_cta','internal','external']);
 assert.deepEqual(r.calls.map(c=>c[2].destination),['/#contact','/about.html','pointpt.com']);
 assert.ok(!JSON.stringify(r.calls).includes('private')); assert.ok(!JSON.stringify(r.calls).includes('secret'));
});
test('ignore local preview, non HTTP links, synthetic or right clicks; middle clicks work',()=>{
 assert.equal(runtime('http://localhost:8080/').listeners.size,0);
 const r=runtime(); r.click('mailto:x@example.org'); r.click('/','click',0,false); r.click('/','auxclick',2); r.click('/','auxclick',1);
 assert.equal(r.calls.length,1); runInNewContext(script,r.context); r.click('/'); assert.equal(r.calls.length,2);
});
test('portfolio uses verified domain; all pages load tracker once',()=>{
 for(const page of ['index','about','pricing','process','privacy','projects']){
  const html=readFileSync(new URL('../'+page+'.html',import.meta.url),'utf8');
  assert.equal((html.match(/assets\/js\/link-analytics\.js/g)||[]).length,1);
  if(page==='projects'){assert.ok(!html.includes('mediumseagreen-goose'));assert.equal((html.match(/https:\/\/pointpt\.com\//g)||[]).length,2);}
 }
});
