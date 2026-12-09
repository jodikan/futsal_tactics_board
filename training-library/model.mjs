export const parts=['엉덩이','허벅지','정강이','종아리','무릎','발목·발','고관절','허리','등','어깨','목','팔·손','가슴','복부·코어','하체','전신','기타'];
export const futsalSkills=['볼 컨트롤','패스','드리블','슈팅','수비·픽소','공격·피보','전술·로테이션','세트피스','체력·워밍업','기타'];
const gym={label:'헬스장 운동',summary:'운동 내용 요약',url:'https://…'};
const body={label:'맨몸운동',summary:'운동 내용 요약',url:'https://…'};
export const tabs={
 futsal:{label:'풋살',summary:'풋살 영상 내용 요약',url:'https://…'},
 'personal-gym':gym, 'personal-body':body
};
export const modes={personal:['futsal','personal-gym','personal-body']};
export const choicesFor=tab=>tab==='futsal'?futsalSkills:parts;
const key='futsal-tactics-board:training-library:v1';
export function cleanUrl(input){
 if(typeof input!=='string')return null;
 const raw=input.trim();if(raw.length>2048||!/^(https?:\/\/)/i.test(raw)||/[\s\\\u0000-\u001f\u007f]/u.test(raw))return null;
 try{const u=new URL(raw);if(!['https:','http:'].includes(u.protocol)||!u.hostname||u.username||u.password)return null;
 if(u.hostname==='instagram.com'||u.hostname.endsWith('.instagram.com')){
   if(/^\/(?:reel|reels|p|tv)\/[^/]+/i.test(u.pathname)){u.searchParams.delete('igsh');u.searchParams.delete('utm_source');}
 }
 return u.href.length<=2048?u.href:null;
 }catch{return null;}
}
export function normalizeParts(tab,value){
 const options=choicesFor(tab);
 return [...new Set(Array.isArray(value)?value:[value])].filter(x=>options.includes(x));
}
export function sameParts(a,b){
 return a.length===b.length&&a.every(x=>b.includes(x));
}
export function parseRows(raw){
 if(raw===null)return [];
 const value=JSON.parse(raw);
 if(!Array.isArray(value))throw new Error('invalid collection');
 return value.flatMap(row=>{
  if(!row||typeof row.id!=='string'||!Object.hasOwn(tabs,row.tab)||typeof row.summary!=='string')return [];
  const parts=normalizeParts(row.tab,row.parts??row.part);
  const url=cleanUrl(row.url);return url&&parts.length?[{...row,part:parts[0],parts,url,summary:row.summary.slice(0,500)}]:[];
 });
}
export function readRows(store){return parseRows(store.getItem(key));}
export function writeRows(store,rows){store.setItem(key,JSON.stringify(rows));}
export function domain(url){
 const name=new URL(url).hostname.replace(/^www\./,'');
 if(name==='youtu.be'||name==='youtube.com'||name.endsWith('.youtube.com'))return 'YouTube';
 if(name==='instagram.com'||name.endsWith('.instagram.com'))return 'Instagram';
 return name;
}
