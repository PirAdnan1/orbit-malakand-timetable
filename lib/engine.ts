/* eslint-disable */
// Timetable engine: constraint placement, validation, Smart Swap helpers.
// All functions work on the state object set with setState(). Pure TypeScript, no I/O.
export const C = { BLK: 0, VID: 0, NID: 0 };
export let S: any = null;
export let TM: any = {};
export function setState(s: any) { S = s; TM = {}; }
export function resetTimes() { TM = {}; }
export const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat'],MAXP=8;

export const toMin=s=>{const a=s.split(':');return +a[0]*60+ +a[1]};
export const fmt=m=>(Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0');
export const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const now=()=>new Date().toISOString();
/* A timetable "unit" (uk) is one School or College section of one wing, e.g. school-Female. Each unit has its own bells, status and versions. */
export const WINGS=['Male','Female'],SCOPES=['school','college','primary','early'],UKS=['school-Male','school-Female','college-Male','college-Female','primary-Combined','early-Combined'];
export const SCN:any={school:'School',college:'College',primary:'Primary',early:'Early'};
export const isComb=(x:any)=>String(x).endsWith('Combined');
export const gUK=(scope:string,wing:string)=>scope+'-'+(scope==='primary'||scope==='early'?'Combined':wing);
export const wTag=(s:any)=>s.wing==='Combined'?SCN[s.scope].slice(0,3):s.wing[0];
export const scOf=uk=>uk.split('-')[0],wOf=uk=>uk.split('-')[1];
export const ukName=uk=>SCN[scOf(uk)]+(isComb(uk)?'':' · '+wOf(uk));
export const defaultCfg=(sc:string)=>{const school:any={start:'08:40',n:8,durs:[40,35,35,35,40,35,35,35],after:4,brk:20,fri:6,fs:{start:'08:00',brk:15,durs:[35,35,35,35,35,35,35,35]},days:[1,1,1,1,1,1]};
 if(sc==='college')return{...JSON.parse(JSON.stringify(school)),start:'08:30',durs:[40,40,40,40,40,40,40,40]};
 const c=JSON.parse(JSON.stringify(school));if(sc==='early'){c.n=6;c.after=3;c.fri=5}return c};
export const SECCOLORS=['Green','Blue','Yellow','Pink','Red','White','Brown'];
export const SUB=id=>S.subjects.find(x=>x.id===id),TCH=id=>S.teachers.find(x=>x.id===id),SEC=id=>S.sections.find(x=>x.id===id);
export const abbr=g=>({'Pre-Medical':'Pre-Med','Pre-Engineering':'Pre-Eng','Computer Science':'CS'})[g]||g;
export const secBase=s=>s.scope!=='college'?`${s.cls} ${s.name}`:`${s.cls} ${s.group} ${s.name}`;
export const secLabel=s=>`${secBase(s)} (${s.wing==='Combined'?SCN[s.scope]:s.wing})`;
export const secShort=s=>s.scope!=='college'?`${s.cls} ${s.name}`:`${s.cls.replace(' Year',' Yr')} ${abbr(s.group)} ${s.name}`;
export const secsOf=uk=>S.sections.filter(s=>s.uk===uk);
export const initTT=(id: string)=>{S.tt[id]=Array.from({length:6},()=>Array(MAXP).fill(null))};
export const ents=e=>e?[e].concat(e.alts||[]):[];

export function times(uk,fri){const c=S.cfg[uk],f=fri&&c.fs,st=f?f.start:c.start,bk=f?f.brk:c.brk,du=f?f.durs:c.durs,n=f?Math.min(c.n,c.fri):c.n;let m=toMin(st);const as=f?f.asm:c.asm;let asm=null;if(as&&as.on&&as.min>0){asm={s:m,e:m+as.min};m+=as.min}const slots=[];let brk=null;for(let i=0;i<n;i++){if(i===c.after){brk={s:m,e:m+bk};m+=bk}const dd=du[i]||35;slots.push({s:m,e:m+dd,d:dd});m+=dd}if(!brk)brk={s:m,e:m+bk};return{slots,brk,asm}}
export const tm=(uk,d)=>{const f=d===4&&S.cfg[uk].fs;const k=f?uk+'F':uk;return TM[k]||(TM[k]=times(uk,!!f))};
export const friDiff=uk=>{const a=tm(uk,0),b=tm(uk,4);return a.slots.slice(0,b.slots.length).some((s,i)=>s.s!==b.slots[i].s||s.e!==b.slots[i].e)};
export const dayOn=(uk,d)=>!!S.cfg[uk].days[d];
export const dayP=(uk,d)=>d===4?Math.min(S.cfg[uk].n,S.cfg[uk].fri):S.cfg[uk].n;
export const capacity=uk=>DAYS.reduce((a,_,d)=>a+(dayOn(uk,d)?dayP(uk,d):0),0);
export const unav=(t,d,p)=>t.unav.some(x=>{const a=x.split(':');return a[0]===DAYS[d]&&(a[1]===undefined||+a[1]===p+1)});
export const bad=(kind,msg)=>({ok:false,kind,msg});
export const cloneSec=id=>JSON.stringify(S.tt[id]),restoreSec=(id,s)=>{S.tt[id]=JSON.parse(s)};
export const cellsOf=id=>{let n=0;S.tt[id].forEach(r=>r.forEach(e=>{n+=ents(e).length}));return n};
export const required=id=>S.reqs.filter(r=>r.sec===id).reduce((a,r)=>a+r.per,0);
export const slotDemand=id=>{const g:any={};let n=0;S.reqs.filter(r=>r.sec===id).forEach(r=>{if(r.grp)g[r.grp]=Math.max(g[r.grp]||0,r.per);else n+=r.per});return n+(Object.values(g) as number[]).reduce((a,b)=>a+b,0)};
export const placedOf=(id,sub)=>{let n=0;S.tt[id].forEach(r=>r.forEach(e=>{if(ents(e).some(x=>x.sub===sub))n++}));return n};
export const clusterOf=r=>r.grp?S.reqs.filter(x=>x.sec===r.sec&&x.grp===r.grp):[r];
export const rotOf=r=>r.rot?S.reqs.filter(x=>x.sec===r.sec&&x.rot===r.rot):[r];
export const teacherUks=(t:any)=>{const u=UKS.filter(x=>(isComb(x)||wOf(x)===t.gender)&&secsOf(x).length);return u.length?u:['school-'+t.gender]};
export function busy(tid,d,s,e){for(const sec of S.sections){const row=S.tt[sec.id][d],T=tm(sec.uk,d);for(let p=0;p<MAXP;p++){const c=row[p];if(!c||!ents(c).some(x=>x.t===tid))continue;const r=T.slots[p];if(r&&r.s<e&&s<r.e)return{sec:sec.id,p}}}return null}
export function roomBusy(room,d,s,e){for(const sec of S.sections){const row=S.tt[sec.id][d],T=tm(sec.uk,d);for(let p=0;p<MAXP;p++){const c=row[p];if(!c||!ents(c).some(x=>x.room===room))continue;const r=T.slots[p];if(r&&r.s<e&&s<r.e)return{sec:sec.id,p}}}return null}
export function canPlace(id,d,p,len,en){
 const sec=SEC(id),uk=sec.uk,T=tm(uk,d),c=S.cfg[uk],E=ents(en);
 if(!dayOn(uk,d))return bad('day','This is not a working day.');
 if(p<0||p+len>dayP(uk,d))return bad('period','That period does not exist on '+DAYS[d]+'.');
 if(p<c.after&&p+len>c.after)return bad('break','This would run through the break.');
 for(let i=0;i<len;i++)if(S.tt[id][d][p+i])return bad('class',`${secLabel(sec)} already has a subject in period ${p+i+1}.`);
 for(let a=0;a<E.length;a++)for(let b=a+1;b<E.length;b++){if(E[a].t===E[b].t)return bad('teacher',`${TCH(E[a].t).name} cannot teach both groups in the same period.`);if(E[a].sub===E[b].sub)return bad('subject','The two groups need different subjects.')}
 for(const x of E){const t=TCH(x.t),rm=x.room&&S.rooms.find(r=>r.name===x.room);if(rm&&!rm.avail)return bad('room',`${x.room} is marked unavailable.`);
  for(let i=0;i<len;i++){const r=T.slots[p+i];
   if(unav(t,d,p+i))return bad('avail',`${t.name} is unavailable on ${DAYS[d]} period ${p+i+1}.`);
   const b=busy(x.t,d,r.s,r.e);if(b)return bad('teacher',`Cannot assign this period. ${t.name} is already teaching ${secLabel(SEC(b.sec))} during this time.`);
   if(x.room){const rb=roomBusy(x.room,d,r.s,r.e);if(rb)return bad('room',`${x.room} is already used by ${secLabel(SEC(rb.sec))} during this time.`)}}
  let n=0;for(const s2 of S.sections)for(let i=0;i<MAXP;i++){if(ents(S.tt[s2.id][d][i]).some(y=>y.t===x.t))n++}
  if(n+len>t.maxDay)return bad('max',`${t.name} would exceed ${t.maxDay} periods on ${DAYS[d]}.`);
  const sb=SUB(x.sub);let k=0;for(let i=0;i<MAXP;i++){if(ents(S.tt[id][d][i]).some(y=>y.sub===x.sub))k++}
  if(k+len>sb.max)return bad('subject',`${sb.name} already has its daily maximum for ${secLabel(sec)} on ${DAYS[d]}.`)}
 return{ok:true}}
export const cp=x=>({sub:x.sub,t:x.t,room:x.room||''});
export function putEntry(id,d,p,len,en){const blk=len>1?'b'+(++C.BLK):null;for(let i=0;i<len;i++)S.tt[id][d][p+i]={...cp(en),lock:!!en.lock,len,pos:i,blk,alts:(en.alts||[]).map(cp)}}
export function takeBlock(id,d,p){const e=S.tt[id][d][p];if(!e)return null;const st=p-(e.pos||0),len=e.len||1;for(let i=0;i<len;i++)S.tt[id][d][st+i]=null;return{start:st,len,en:e}}
export function doMove(id,d1,p1,d2,p2){
 const snap=cloneSec(id),A=S.tt[id][d1][p1];if(!A)return{ok:false,msg:'Nothing to move.'};
 if(A.lock)return{ok:false,msg:'This period is locked.'};
 const lenA=A.len||1,sA=p1-(A.pos||0),B=S.tt[id][d2][p2];let sB=p2,lenB=0;
 if(B){if(B.lock)return{ok:false,msg:'The target period is locked.'};lenB=B.len||1;sB=p2-(B.pos||0);if(lenA!==lenB)return{ok:false,msg:'The periods have different lengths. Use Smart Swap instead.'};p2=sB}
 if(d1===d2&&sA===p2)return{ok:false,msg:'Same position.'};
 const a=takeBlock(id,d1,sA),b=B?takeBlock(id,d2,sB):null;
 let r=canPlace(id,d2,p2,lenA,a.en);if(!r.ok){restoreSec(id,snap);return r}
 putEntry(id,d2,p2,lenA,a.en);
 if(b){r=canPlace(id,d1,sA,lenB,b.en);if(!r.ok){restoreSec(id,snap);return r}putEntry(id,d1,sA,lenB,b.en)}
 return{ok:true,a:a.en,b:b&&b.en,d2,p2}}
export function tdi(){const m={};for(const sec of S.sections){for(let d=0;d<6;d++){const T=tm(sec.uk,d);for(let p=0;p<MAXP;p++){const c=S.tt[sec.id][d][p];if(!c)continue;const r=T.slots[p];if(!r)continue;ents(c).forEach(e=>{((m[e.t]=m[e.t]||{})[d]=(m[e.t][d]||[])).push({s:r.s,e:r.e,p})})}}}
 for(const t in m)for(const d in m[t])m[t][d].sort((a,b)=>a.s-b.s);return m}
export const BRK=()=>Math.max(...UKS.map(u=>S.cfg[u].brk));
export function softScore(){let sc=0;
 for(const sec of S.sections)for(let d=0;d<6;d++){if(!dayOn(sec.uk,d))continue;const row=S.tt[sec.id][d];let filled=0,last=-1,diff=0;const seen={};
  for(let p=0;p<MAXP;p++){const e=row[p];if(!e)continue;filled++;last=p;diff+=SUB(e.sub).diff;if(!e.pos){seen[e.sub]=(seen[e.sub]||0)+1}
   const q=row[p-1];if(q&&q.sub===e.sub&&q.blk!==e.blk)sc+=5}
  for(const k in seen)if(seen[k]>1)sc+=7*(seen[k]-1);sc+=3*(last+1-filled);if(diff>9)sc+=(diff-9)*2}
 const M=tdi();
 for(const t of S.teachers){const dm=M[t.id]||{};const cnt=[];
  for(let d=0;d<6;d++){const a=dm[d]||[];cnt.push(a.length);let run=1;
   for(let i=1;i<a.length;i++){const gap=a[i].s-a[i-1].e;if(gap>=70)sc+=2*Math.floor(gap/40);run=gap<=BRK()?run+1:1;if(run>4)sc+=3}
   a.forEach(x=>{if(t.pref.includes(DAYS[d]+':'+(x.p+1)))sc+=6})}
  const av=cnt.reduce((a,b)=>a+b,0)/6;cnt.forEach(c=>{sc+=(c-av)*(c-av)*.6})}
 return Math.round(sc)}
export function costOf(u,d,p){const r=u.r,sub=SUB(r.sub),row=S.tt[u.sec][d];let c=0,same=0,filled=0,diff=0;
 for(let i=0;i<MAXP;i++){const e=row[i];if(!e)continue;filled++;diff+=SUB(e.sub).diff;if(e.sub===r.sub)same++}
 c+=same*60;const pv=row[p-1],nx=row[p+u.len];if(pv&&pv.sub===r.sub)c+=25;if(nx&&nx.sub===r.sub)c+=25;
 c+=Math.max(0,p-filled)*4+Math.max(0,diff+sub.diff*u.len-8)*3+p*sub.diff*.4;
 [r].concat(u.alts||[]).forEach(x=>{let tc=0;for(const s2 of S.sections)for(let i=0;i<MAXP;i++){if(ents(S.tt[s2.id][d][i]).some(y=>y.t===x.t))tc++}c+=tc*3;if(TCH(x.t).pref.includes(DAYS[d]+':'+(p+1)))c+=30});
 return c+((d*5+p*3+r.sub.charCodeAt(0))%7)*.3}
export function entryFor(r,alts,len){const mk=x=>{const sb=SUB(x.sub);return{sub:x.sub,t:x.t,room:(len>1&&sb.lab)?sb.lab:''}};return{...mk(r),lock:false,alts:(alts||[]).map(mk)}}
/* Day-wise rotation: subjects of one rotation group share ONE period slot, each on its own days (e.g. Islamiyat Mon-Wed, Pakistan Studies Thu-Sat). Teachers are checked per day, so the reversed arrangement in another class at the same time is clash-free. */
export function placeRot(id:string,cl:any[]){const sec=SEC(id),need=cl.map(r=>Math.max(0,r.per-placedOf(id,r.sub)));
 if(!need.some(n=>n>0))return{failed:[] as any[],n:0};
 const used=new Set();cl.forEach(r=>S.tt[id].forEach(row=>row.forEach((e,p)=>{if(e&&ents(e).some(x=>x.sub===r.sub))used.add(p)})));
 const perms:number[][]=[],perm=(a:number[],b:number[])=>{if(!a.length)perms.push(b);a.forEach((x,i)=>perm(a.filter((_,j)=>j!==i),b.concat(x)))};perm(cl.map((_,i)=>i),[]);
 let best:any=null;
 for(let p=0;p<MAXP;p++)for(const pm of perms){const plan:any[]=[];let cost=used.size&&!used.has(p)?100:0,ok=true;const taken=new Set();
  for(const i of pm){const r=cl[i],en=entryFor(r,[],1);let k=need[i];
   for(let d=0;d<6&&k>0;d++){if(taken.has(d)||!dayOn(sec.uk,d)||p>=dayP(sec.uk,d))continue;if(!canPlace(id,d,p,1,en).ok)continue;plan.push([d,p,en]);taken.add(d);k--;cost+=costOf({sec:id,r,alts:[],len:1},d,p)}
   if(k>0){ok=false;break}}
  if(ok&&(!best||cost<best.cost))best={cost,plan}}
 if(best){best.plan.forEach(([d,p,en])=>putEntry(id,d,p,1,en));return{failed:[] as any[],n:best.plan.length}}
 return{failed:cl.flatMap((r,i)=>Array.from({length:need[i]},()=>({sec:id,r,alts:[] as any[],len:1}))),n:0}}
export function solve(ids){
 for(const id of ids)for(let d=0;d<6;d++)for(let p=0;p<MAXP;p++){const e=S.tt[id][d][p];if(e&&!e.lock)S.tt[id][d][p]=null}
 const units:any[]=[],load:any={},rotU:any[]=[];S.reqs.forEach(r=>load[r.t]=(load[r.t]||0)+r.per);
 for(const id of ids){const rs=S.reqs.filter(x=>x.sec===id),done=new Set();
  for(const r of rs){if(done.has(r.id))continue;if(r.rot){const cl=rs.filter(x=>x.rot===r.rot);cl.forEach(x=>done.add(x.id));rotU.push({sec:id,cl});continue}done.add(r.id);const alts=r.grp?rs.filter(x=>x.grp===r.grp&&!done.has(x.id)):[];alts.forEach(x=>done.add(x.id));
   const rem=r.per-placedOf(id,r.sub);if(rem<=0)continue;
   let lb=0;S.tt[id].forEach(row=>row.forEach(e=>{if(e&&e.pos===0&&e.len>1&&ents(e).some(x=>x.sub===r.sub))lb++}));
   const dbl=Math.max(0,Math.min(r.dbl-lb,Math.floor(rem/2)));
   for(let i=0;i<dbl;i++)units.push({sec:id,r,alts,len:2});for(let i=0;i<rem-2*dbl;i++)units.push({sec:id,r,alts,len:1})}}
 for(const ru of rotU){const o=placeRot(ru.sec,ru.cl);o.failed.forEach(x=>units.push(x))}
 const ld=u=>Math.max(load[u.r.t],...(u.alts||[]).map(a=>load[a.t]));
 units.sort((a,b)=>b.len-a.len||(b.alts.length-a.alts.length)||ld(b)-ld(a)||b.r.per-a.r.per||(a.sec<b.sec?-1:1));
 const failed=[];
 for(const u of units){const sec=SEC(u.sec),en=entryFor(u.r,u.alts,u.len);let best=null,bc=1e9;
  for(let d=0;d<6;d++){if(!dayOn(sec.uk,d))continue;for(let p=0;p+u.len<=dayP(sec.uk,d);p++){if(!canPlace(u.sec,d,p,u.len,en).ok)continue;const c=costOf(u,d,p);if(c<bc){bc=c;best=[d,p]}}}
  if(best)putEntry(u.sec,best[0],best[1],u.len,en);else failed.push(u)}
 return{placed:units.length-failed.length,failed}}
export function optimize(ids,iters=2500){const rnd=mulberry(7),start=softScore();let cur=start,acc=0;const pk=n=>Math.floor(rnd()*n);
 for(let k=0;k<iters;k++){const id=ids[pk(ids.length)],uk=SEC(id).uk,d1=pk(6),p1=pk(MAXP),d2=pk(6),p2=pk(MAXP);
  if(!dayOn(uk,d1)||!dayOn(uk,d2))continue;const A=S.tt[id][d1][p1],B=S.tt[id][d2][p2];
  if(!A||A.lock||A.len>1||(B&&(B.lock||B.len>1))||(d1===d2&&p1===p2))continue;
  const snap=cloneSec(id),r=doMove(id,d1,p1,d2,p2);if(!r.ok)continue;
  const s=softScore();if(s<cur){cur=s;acc++}else restoreSec(id,snap)}
 return{before:start,after:cur,moves:acc}}
export function placeMissing(id,r){if(r.rot){const o=placeRot(id,rotOf(r));if(o.n)return o.n}const sec=SEC(id),cl=clusterOf(r),main=cl[0],alts=cl.slice(1);let n=0;const need=main.per-placedOf(id,main.sub);
 for(let k=0;k<need;k++){const en=entryFor(main,alts,1),u={sec:id,r:main,alts,len:1};let best=null,bc=1e9;
  for(let d=0;d<6;d++){if(!dayOn(sec.uk,d))continue;for(let p=0;p<dayP(sec.uk,d);p++){if(!canPlace(id,d,p,1,en).ok)continue;const c=costOf(u,d,p);if(c<bc){bc=c;best=[d,p]}}}
  if(!best)break;putEntry(id,best[0],best[1],1,en);n++}return n}
export function why(id,r){const t=TCH(r.t),dem=S.reqs.filter(x=>x.t===r.t).reduce((a,x)=>a+x.per,0);
 if(dem>t.maxWeek)return `${t.name} is asked to teach ${dem} periods but the weekly maximum is ${t.maxWeek}.`;
 const more=clusterOf(r).filter(x=>x!==r).map(x=>TCH(x.t).name);
 return `No period exists where ${secLabel(SEC(id))}, ${t.name}${more.length?' and '+more.join(', '):''}${SUB(r.sub).lab&&r.dbl?' and '+SUB(r.sub).lab:''} are all free.`}
/* every teaching record (one per subject group in a period) */
export function units(){const u=[];for(const sec of S.sections)for(let d=0;d<6;d++){if(!dayOn(sec.uk,d))continue;for(let p=0;p<MAXP;p++){const c=S.tt[sec.id][d][p];if(c&&!c.pos)ents(c).forEach((x,k)=>u.push({sec:sec.id,uk:sec.uk,d,p,len:c.len||1,e:x,k}))}}return u}
export const urng=(u,i)=>tm(u.uk,u.d).slots[u.p+i];
export function ovl(a,b){if(a.d!==b.d)return null;for(let i=0;i<a.len;i++){const x=urng(a,i);if(!x)continue;for(let j=0;j<b.len;j++){const y=urng(b,j);if(y&&x.s<y.e&&y.s<x.e)return{x,y}}}return null}
export function validateAll(){const U=units(),hard=[],soft=[],cells=new Set();let nT=0,nR=0,short=0;
 const kk=u=>`${u.sec}|${u.d}|${u.p}|${u.k}`,mark=u=>{for(let i=0;i<u.len;i++)cells.add(`${u.sec}|${u.d}|${u.p+i}`)},ds=u=>({sec:u.sec,d:u.d,p:u.p,len:u.len,sub:u.e.sub,t:u.e.t,room:u.e.room,k:u.k});
 for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const a=U[i],b=U[j];if(a.d!==b.d)continue;const sT=a.e.t===b.e.t,sR=!!a.e.room&&a.e.room===b.e.room;if(!sT&&!sR)continue;const o=ovl(a,b);if(!o)continue;
  if(sT){hard.push({id:`T|${a.e.t}|${kk(a)}|${kk(b)}`,kind:'teacher',t:a.e.t,d:a.d,x:o.x,a:ds(a),b:ds(b),secs:[a.sec,b.sec]});nT++}
  if(sR){hard.push({id:`R|${a.e.room}|${kk(a)}|${kk(b)}`,kind:'room',room:a.e.room,d:a.d,x:o.x,a:ds(a),b:ds(b),secs:[a.sec,b.sec]});nR++}
  mark(a);mark(b)}
 const dc={};
 for(const u of U){const t=TCH(u.e.t);for(let i=0;i<u.len;i++)if(unav(t,u.d,u.p+i)){hard.push({id:`A|${kk(u)}|${i}`,kind:'avail',t:t.id,d:u.d,x:urng(u,i),a:ds(u),secs:[u.sec]});mark(u)}
  const k=u.e.t+'|'+u.d;dc[k]=(dc[k]||0)+u.len}
 for(const k in dc){const[t,d]=k.split('|'),T=TCH(t);if(dc[k]>T.maxDay)hard.push({id:'D|'+k,kind:'max',t,d:+d,n:dc[k],secs:[]})}
 for(const t of S.teachers){let w=0;for(const k in dc)if(k.startsWith(t.id+'|'))w+=dc[k];if(w>t.maxWeek)hard.push({id:'W|'+t.id,kind:'week',t:t.id,n:w,secs:[]})}
 for(const r of S.reqs){const h=placedOf(r.sec,r.sub);if(h<r.per){short+=r.per-h;hard.push({id:'Q|'+r.id,kind:'req',r,miss:r.per-h,secs:[r.sec]})}
  const sc=SEC(r.sec),t=TCH(r.t);if(t&&sc&&sc.wing!=='Combined'&&t.gender!==sc.wing)soft.push({id:'w|'+r.id,kind:'wing',t:t.id,secs:[r.sec],msg:`${t.name} (${t.gender}) teaches ${SUB(r.sub).name} in the ${sc.wing.toLowerCase()} section ${secBase(sc)}.`})}
 const M=tdi();
 for(const t of S.teachers){const dm=M[t.id]||{},cnt=[];for(let d=0;d<6;d++){const a=dm[d]||[];cnt.push(a.length);let run=1;
  for(let i=1;i<a.length;i++){const g=a[i].s-a[i-1].e;if(g>=70)soft.push({id:`g|${t.id}|${d}|${i}`,kind:'gap',t:t.id,d,msg:`${t.name} has an idle gap of ${g} minutes on ${DAYS[d]}.`});run=g<=BRK()?run+1:1;if(run===5)soft.push({id:`r|${t.id}|${d}`,kind:'run',t:t.id,d,msg:`${t.name} teaches more than 4 periods in a row on ${DAYS[d]}.`})}
  a.forEach(x=>{if(t.pref.includes(DAYS[d]+':'+(x.p+1)))soft.push({id:`p|${t.id}|${d}|${x.p}`,kind:'pref',t:t.id,d,msg:`${t.name} is scheduled in a preferred free period (${DAYS[d]} ${x.p+1}).`})})}
  if(Math.max(...cnt)-Math.min(...cnt.filter((_,d)=>dayOn('school-Male',d)))>=5)soft.push({id:'u|'+t.id,kind:'uneven',t:t.id,msg:`${t.name} has an uneven week (${cnt.join('/')}).`})}
 for(const u of U){if(u.len>1||u.k)continue;const q=S.tt[u.sec][u.d][u.p-1];if(q&&q.sub===u.e.sub&&q.len===1)soft.push({id:`a|${kk(u)}`,kind:'adj',secs:[u.sec],msg:`${SUB(u.e.sub).name} appears in back-to-back periods for ${secLabel(SEC(u.sec))} on ${DAYS[u.d]}.`})}
 return{hard,soft,cells,nT,nR,short,U}}
export function tstats(tid){const t=TCH(tid),M=tdi(),dm=M[tid]||{},per=[],cl=new Set(),sb=new Set();let run=0;
 for(let d=0;d<6;d++){const a=dm[d]||[];per.push(a.length);let r=a.length?1:0;for(let i=1;i<a.length;i++){r=a[i].s-a[i-1].e<=BRK()?r+1:1;run=Math.max(run,r)}run=Math.max(run,r)}
 S.sections.forEach(s=>S.tt[s.id].forEach(row=>row.forEach(c=>{ents(c).forEach(e=>{if(e.t===tid){cl.add(s.id);sb.add(e.sub)}})})));
 const w=per.reduce((a,b)=>a+b,0);return{t,per,w,cl:cl.size,sb:sb.size,run,free:t.maxWeek-w,util:w/t.maxWeek*100}}
export function snapshot(uk: string,label: string,by?: string){const d={};secsOf(uk).forEach(s=>d[s.id]=S.tt[s.id]);S.versions.unshift({id:++C.VID,uk,label,by:by||'System',at:now(),status:S.status[uk],data:JSON.stringify(d)})}
export function notify(kind: string,title: string,body: string,teachers?: any){S.notes.unshift({id:++C.NID,kind,title,body,at:now(),teachers:teachers||'*'})}