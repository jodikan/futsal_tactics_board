import {tabs,modes,choicesFor,normalizeParts,sameParts,cleanUrl,readRows,writeRows,domain} from './model.mjs?v=8';
const $=id=>document.getElementById(id);
const form=$('entry'),summary=$('summary'),url=$('url'),filter=$('filter');
const trigger=$('part-trigger'), picker=$('part-picker'), menu=$('part-options');
const tabButtons=[...document.querySelectorAll('[role=tab]')];
const mode='personal'; let tab='futsal', edit=null, rows=[], storageError=false;
const filters=Object.fromEntries(Object.keys(tabs).map(key=>[key,''])), drafts=new Map();

const option=(value,text)=>new Option(text,value);
let chosen=[], pending=new Set();
function syncPicker(){
 const placeholder=tab==='futsal'?'훈련 유형을 선택하세요':'부위를 선택하세요';
 const v=$('part-value');
 v.textContent=chosen.length>2?chosen.slice(0,2).join(' · ')+' 외 '+(chosen.length-2)+'개':chosen.join(' · ')||placeholder;
 trigger.setAttribute('aria-label','구분 (필수): '+(chosen.join(', ')||placeholder));
}
function paintPicker(){
 menu.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(pending.has(b.dataset.value))));
 $('picker-count').textContent=pending.size+'개 선택';
}
trigger.addEventListener('click',()=>{
 if(picker.open)return;
 pending=new Set(chosen);paintPicker();picker.showModal();trigger.setAttribute('aria-expanded','true');
 (menu.querySelector('[aria-pressed=true]')||menu.querySelector('button'))?.focus();
});
$('picker-apply').addEventListener('click',()=>{
 chosen=normalizeParts(tab,[...pending]);syncPicker();clear();picker.close();
});
$('picker-close').addEventListener('click',()=>picker.close());
picker.addEventListener('close',()=>{trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true});});
picker.addEventListener('click',e=>{
 if(e.target!==picker)return;
 const b=picker.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)picker.close();
});
menu.addEventListener('keydown',e=>{
 const list=[...menu.querySelectorAll('button')], i=list.indexOf(e.target);
 const n=e.key==='ArrowDown'?Math.min(i+1,list.length-1):e.key==='ArrowUp'?Math.max(i-1,0):e.key==='Home'?0:e.key==='End'?list.length-1:-1;
 if(i<0||n<0)return;e.preventDefault();list[n].focus();
});
function options(){
 const skill=tab==='futsal',name=skill?'유형':'부위';
 filter.replaceChildren(option('',skill?'모든 유형':'모든 부위'));
 menu.replaceChildren();$('picker-title').textContent=skill?'훈련 유형 선택':'부위 선택';
 for(const n of choicesFor(tab)){
   filter.add(option(n,n));
   const li=document.createElement('li'), b=button(n,()=>{if(pending.has(n))pending.delete(n);else pending.add(n);paintPicker();});
   b.className='picker-option';b.setAttribute('aria-label',n);b.dataset.value=n;li.append(b);menu.append(li);
 }
 syncPicker();
 $('filter-label').textContent=name+' 필터';filter.setAttribute('aria-label',name+' 필터');
}
function read(){try{rows=readRows(localStorage);storageError=false;}catch{storageError=true;}}
function el(tag,cls,label){const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;}
function link(u,label){
 const a=el('a','open',label);a.href=u;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function button(label,handler){const b=el('button','quiet',label);b.type='button';b.onclick=handler;return b;}
function alertText(s,node){
 $('problem').textContent=s;$('problem').hidden=!s;
 for(const i of [trigger,url])i.removeAttribute('aria-invalid');
 if(node){node.setAttribute('aria-invalid','true');node.setAttribute('aria-describedby','problem');node.focus();}
}
function clear(){for(const i of [trigger,url])i.removeAttribute('aria-describedby');alertText('');}
function announce(s){$('notice').textContent=s;}
function current(){return {parts:[...chosen],summary:summary.value,url:url.value,edit};}
function setDraft(d){
 chosen=normalizeParts(tab,d?.parts??d?.part);syncPicker();summary.value=d?.summary||'';url.value=d?.url||'';edit=d?.edit||null;
 $('save').textContent=edit?'변경 저장':'영상 저장';$('cancel').hidden=!edit;
 $('form-title').textContent=tabs[tab].label+(edit?' 영상 편집':' 영상 추가');
 clear();if(storageError)alertText('이 브라우저에서 보관함을 읽을 수 없어요. 일반 모드에서 사이트 데이터 설정을 확인해 주세요.');
}
function store(next){
 if(storageError){alertText('기존 보관함을 읽을 수 없어 저장하지 않았어요. 브라우저의 사이트 데이터 설정을 확인해 주세요.');return false;}
 try{writeRows(localStorage,next);rows=next;return true;}
 catch{alertText('저장하지 못했어요. 브라우저의 사이트 데이터 설정이나 저장 공간을 확인해 주세요.');return false;}
}
function row(entry,preset=false){
 const li=el('li','video'), heading=el('div','video-top');
 for(const name of entry.parts??[entry.part])heading.append(el('span','pill',name));
 heading.append(el('span','source',domain(entry.url)));li.append(heading);
 if(preset)li.append(el('h3','',entry.title));
 if(entry.summary)li.append(el('p','description',entry.summary));
 const actions=el('div','row-actions');actions.append(link(entry.url,preset?'원본 영상 열기':'영상 열기'));
 if(!preset){
   actions.append(button('수정',()=>{setDraft({...entry,edit:entry.id});trigger.focus();}),button('삭제',()=>{
    if(!window.confirm('이 영상을 보관함에서 삭제할까요?'))return;
    read();
    if(store(rows.filter(v=>v.id!==entry.id))){
     if(edit===entry.id)setDraft();
     render();$('save').focus();announce('영상을 삭제했어요.');
    }
   }));
 }
 li.append(actions);return li;
}
function render(){
 const all=rows.filter(r=>r.tab===tab), displayed=all.filter(r=>!filter.value||r.parts.includes(filter.value));
 $('total').textContent=String(all.length);
 $('videos').replaceChildren(...displayed.map(r=>row(r)));
 $('empty').hidden=displayed.length>0;
 $('empty').textContent=storageError?'보관함을 읽을 수 없어요.':filter.value?(tab==='futsal'?'이 유형에 저장한 영상이 없어요.':'이 부위에 저장한 영상이 없어요.'):'아직 저장한 영상이 없어요.';
}
function select(next,remember=true){
 if(remember)drafts.set(tab,current());
 tab=next;
 const actual=modes[mode].map((key,i)=>[key,i===0?key:i===1?'gym':'body']);
 for(const b of tabButtons){
   const mapped=actual.find(([key,id])=>id===b.dataset.tab);
   b.hidden=!mapped;b.dataset.activeKey=mapped?.[0]||'';
   const on=mapped?.[0]===next;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
 }
 $('panel').setAttribute('aria-labelledby',tabButtons.find(b=>b.dataset.activeKey===tab).id);
 $('summary-title').textContent=tabs[tab].summary;url.placeholder=tabs[tab].url;
 options();filter.value=filters[tab];setDraft(drafts.get(tab));render();
}
for(const b of tabButtons)b.addEventListener('click',()=>{if(b.dataset.activeKey)select(b.dataset.activeKey);});
$('tab-futsal').parentElement.addEventListener('keydown',e=>{
 const vb=tabButtons.filter(b=>!b.hidden),i=vb.findIndex(b=>b===e.target);if(i<0)return;
 const n=e.key==='ArrowRight'?(i+1)%vb.length:e.key==='ArrowLeft'?(i+vb.length-1)%vb.length:e.key==='Home'?0:e.key==='End'?vb.length-1:null;
 if(n===null)return;e.preventDefault();vb[n].click();vb[n].focus();
});
filter.addEventListener('change',()=>{filters[tab]=filter.value;render();});
$('cancel').addEventListener('click',()=>{setDraft();trigger.focus();});
form.addEventListener('submit',e=>{
 e.preventDefault();clear();
 if(!chosen.length)return alertText(tab==='futsal'?'구분에서 풋살 훈련 유형을 선택해 주세요.':'구분에서 부위를 선택해 주세요.',trigger);
 const address=cleanUrl(url.value);
 if(!address)return alertText('https:// 또는 http://로 시작하는 영상 주소를 붙여넣어 주세요.',url);
 read();
 const prior=edit&&rows.find(r=>r.id===edit&&r.tab===tab);
 if(edit&&!prior)return alertText('편집할 영상을 찾을 수 없어요. 편집 취소 후 다시 열어 주세요.');
 if(rows.some(r=>r.id!==edit&&r.tab===tab&&sameParts(r.parts,chosen)&&r.url===address))return alertText('이 구분에 이미 저장한 영상이에요.',url);
 const entry={id:prior?.id||crypto.randomUUID(),tab,part:chosen[0],parts:[...chosen],summary:summary.value.trim().slice(0,500),url:address};
 if(!store(prior?rows.map(r=>r===prior?entry:r):[entry,...rows]))return;
 if(filter.value&&!entry.parts.includes(filter.value))filter.value=filters[tab]='';
 setDraft();render();announce(prior?'변경 내용을 저장했어요.':'영상을 저장했어요.');
});
window.addEventListener('storage',()=>{read();render();});
read(); select('futsal',false);
