/* Oppdatering av tall – faste regler, ingen kunstig intelligens.
   Henter direkte fra SSBs åpne API (data.ssb.no) og Norges Banks åpne API (data.norges-bank.no).
   Tallene som fulgte med programmet ligger i data.js, som en daglig GitHub-jobb holder oppdatert (se oppdatering/). Nye tall lagres i nettleseren på denne PC-en.
   Hvis noe ser feil ut eller ikke kan hentes, beholdes tallene som allerede vises. */
(function(){
const SSB='https://data.ssb.no/api/pxwebapi/v2/tables/';
const CK='mk-data-cache',TK='mk-data-sjekket',HOURS=12;
const ls={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const clone=o=>JSON.parse(JSON.stringify(o));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dLang=s=>{const d=new Date(String(s).slice(0,10)+'T12:00:00');return isNaN(d)?String(s):d.toLocaleDateString('nb-NO',{day:'numeric',month:'long',year:'numeric'})};
const near=(a,b,p)=>a!=null&&b!=null&&b!==0&&Math.abs(a/b-1)<=p;
function fail(t){throw new Error(t)}

/* ---- kontroll av hele datasettet ---- */
function valid(D){try{
 const need=['hentet','Q','FQ','OMS','FY25','KRAW','IQ','IDX','ZONES','RM','RK','RY','R2','NY','NAER','marked'];
 if(need.some(k=>D[k]==null))return false;
 const n=D.Q.length;if(n<5)return false;
 for(const k in D.FQ){const a=D.FQ[k];if(a.length!==5)return false;for(let i=1;i<5;i++)if(a[i].length!==n)return false}
 if(D.FQ['0'][1].some(v=>!(v>1000)))return false;
 for(const k in D.IDX)if(D.IDX[k].length!==D.IQ.length)return false;
 for(const k in D.R2)if(D.R2[k].length!==D.RY.length)return false;
 if(D.RM.length!==9||D.RK.length!==9)return false;
 if(D.KRAW.split('\n').length<300)return false;
 return true}catch(e){return false}}

/* ---- start: tallene som fulgte med, eller nyere tall lagret på denne PC-en ---- */
window.MK_START=function(){const B=window.MK_DATA;const c=ls.get(CK);
 if(c&&c.D&&valid(c.D)&&String(c.D.hentet)>=String(B.hentet)){
  if(B.marked&&B.marked.en)c.D.marked.en=clone(B.marked.en);   /* Eiendom Norge kommer bare med programmet */
  for(const k in B)if(!(k in c.D))c.D[k]=clone(B[k]);   /* nøkler som bare finnes i programmet */
  return c.D}
 return clone(B)};

/* ---- JSON-stat2 fra SSB ---- */
async function ssb(t,vc){const q=Object.entries(vc).map(([k,v])=>`valueCodes[${k}]=${encodeURIComponent(v)}`).join('&');
 const r=await fetch(`${SSB}${t}/data?lang=no&${q}`,{cache:'no-store'});if(!r.ok)fail(`SSB ${t}: ${r.status}`);return cube(await r.json())}
function cube(j){const ids=j.id,size=j.size;
 const dims=ids.map(id=>{const c=j.dimension[id].category;let codes;if(Array.isArray(c.index))codes=c.index.slice();else if(c.index){codes=[];for(const k in c.index)codes[c.index[k]]=k}else codes=Object.keys(c.label||{});
  const pos={};codes.forEach((x,i)=>pos[x]=i);return{id,codes,label:c.label||{},pos}});
 const val=j.value;
 const get=s=>{let o=0;for(let d=0;d<ids.length;d++){const p=dims[d].pos[s[ids[d]]];if(p==null)return null;o=o*size[d]+p}const v=val[o];return v==null||v===''?null:+v};
 return{get,dim:id=>dims[ids.indexOf(id)]}}

/* a) Kvm-pris per kvartal, fylker – tabell 14310 */
async function kvartal(D){const R=Object.keys(D.FQ),B=['00','01','02','03'];
 const c=await ssb('14310',{Region:R.join(','),Boligtype:B.join(','),ContentsCode:'KvPris,Omsetninger',Tid:'top(7)'});
 const Q=c.dim('Tid').codes.slice().sort();if(Q.length<5)fail('for få kvartaler');
 const L=Q[Q.length-1],old=D.Q[D.Q.length-1];if(L<=old)return false;
 const FQ={},OMS={};
 for(const r of R){const a=[D.FQ[r][0]];
  for(const b of B){const s=Q.map(t=>c.get({Region:r,Boligtype:b,ContentsCode:'KvPris',Tid:t}));if(b==='00'&&s.some(v=>v==null))fail('mangler kvm-pris '+r);a.push(s)}
  FQ[r]=a;OMS[r]=B.map(b=>c.get({Region:r,Boligtype:b,ContentsCode:'Omsetninger',Tid:L}))}
 const oi=Q.indexOf(old);if(oi>=0&&!near(FQ['0'][1][oi],D.FQ['0'][1][D.Q.length-1],.05))fail('kvartalstall stemmer ikke med de gamle');
 if(!near(FQ['0'][1][Q.length-1],D.FQ['0'][1][D.Q.length-1],.25))fail('landssnittet endret seg mer enn 25 %');
 D.Q=Q;D.FQ=FQ;D.OMS=OMS;return true}

/* b) Prisindeks for brukte boliger – tabell 07221 */
const IR={TOTAL:'Hele landet','001':'Oslo med Bærum','002':'Stavanger','003':'Bergen','004':'Trondheim','005':'Akershus uten Bærum','006':'Østfold, Buskerud, Vestfold og Telemark','007':'Innlandet','008':'Agder og Rogaland uten Stavanger','009':'Møre og Romsdal og Vestland uten Bergen','010':'Trøndelag uten Trondheim','011':'Nord-Norge'};
async function indeks(D){const c=await ssb('07221',{Region:Object.keys(IR).join(','),Boligtype:'00',ContentsCode:'Boligindeks',Tid:'*'});
 const T=c.dim('Tid').codes.filter(t=>t>=D.IQ[0]).sort();if(T[T.length-1]<=D.IQ[D.IQ.length-1])return false;
 const IDX={};for(const [k,n] of Object.entries(IR)){const s=T.map(t=>c.get({Region:k,Boligtype:'00',ContentsCode:'Boligindeks',Tid:t}));if(s.some(v=>v==null))fail('mangler indeks '+n);IDX[n]=s}
 const h=IDX['Hele landet'],o=D.IDX['Hele landet'];if(!near(h[h.length-1],o[o.length-1],.25))fail('indeksen endret seg mer enn 25 %');
 D.IQ=T;D.IDX=IDX;return true}

/* c) Kvm-pris per kommune, årstall – tabell 14545 */
async function kommuner(D){const t=await ssb('14545',{Region:'0',Boligtype:'00',ContentsCode:'KvPris',Tid:'top(1)'});
 const yr=t.dim('Tid').codes[0],cur=String(D.kommuneAar||'2025');if(!yr||yr<=cur)return false;
 const c=await ssb('14545',{Region:'*',Boligtype:'00,01,02,03',ContentsCode:'KvPris,Omsetninger',Tid:yr});
 const reg=c.dim('Region'),names={};D.KRAW.split('\n').forEach(l=>{const p=l.split(';');names[p[0]]=p[1]});
 const g=(r,b,k)=>c.get({Region:r,Boligtype:b,ContentsCode:k,Tid:yr}),e=v=>v==null?'':String(Math.round(v));
 const lines=[],FY={};
 for(const r of reg.codes){
  if(r.length===4&&!r.startsWith('21')){const v=['00','01','02','03'].map(b=>g(r,b,'KvPris')),o=g(r,'00','Omsetninger');
   if(names[r]==null&&v.every(x=>x==null)&&o==null)continue;
   lines.push([r,names[r]||String(reg.label[r]||r),...v.map(e),e(o)].join(';'))}
  else if(r.length===2&&r!=='21'){FY[r]=[...['00','01','02','03'].map(b=>g(r,b,'KvPris')),g(r,'00','Omsetninger')]}}
 if(lines.length<300||!FY['03'])fail('for få kommuner');
 if(D.FY25['03']&&!near(FY['03'][0],D.FY25['03'][0],.4))fail('Oslo endret seg mer enn 40 %');
 D.KRAW=lines.join('\n');D.FY25=FY;D.kommuneAar=yr;return true}

/* d) Husleie – tabell 09895 */
const ZC=['00','01','02','03','04','05','20','21','22'],RC=['1','2','3','4','5+'];
const R2C={'Hele landet':'00','Oslo og Bærum':'01','Bergen':'03','Trondheim':'04','Stavanger':'05','Små tettsteder og spredtbygd':'22'};
async function husleie(D){const t=await ssb('09895',{Soner2:'00',AntRom:'2',ContentsCode:'Husleie',Tid:'top(1)'});
 const yr=t.dim('Tid').codes[0];if(!yr||yr<=D.RY[D.RY.length-1])return false;
 const c=await ssb('09895',{Soner2:ZC.join(','),AntRom:RC.join(','),ContentsCode:'Husleie,Husleiear',Tid:'*'});
 const RY=c.dim('Tid').codes.filter(y=>y>=D.RY[0]).sort();if(RY[RY.length-1]!==yr)fail('husleieår stemmer ikke');
 const g=(z,r,k,y)=>c.get({Soner2:z,AntRom:r,ContentsCode:k,Tid:y});
 const RM=ZC.map(z=>RC.map(r=>g(z,r,'Husleie',yr))),RK=ZC.map(z=>RC.map(r=>g(z,r,'Husleiear',yr)));
 const R2={};for(const [n,z] of Object.entries(R2C))R2[n]=RY.map(y=>g(z,'2','Husleie',y));
 if(!near(RM[0][1],D.RM[0][1],.25))fail('husleien endret seg mer enn 25 %');
 D.RM=RM;D.RK=RK;D.RY=RY;D.R2=R2;return true}

/* e) Styringsrenten – Norges Bank */
async function rente(D){const start=iso(new Date(Date.now()-500*864e5));
 const r=await fetch(`https://data.norges-bank.no/api/data/IR/B.KPRA.SD.R?format=sdmx-json&startPeriod=${start}&locale=no`,{cache:'no-store'});if(!r.ok)fail('Norges Bank: '+r.status);
 const j=await r.json(),ds=j.data.dataSets[0],sk=Object.keys(ds.series)[0],obs=ds.series[sk].observations,tv=j.data.structure.dimensions.observation[0].values;
 const p=Object.keys(obs).map(k=>[tv[+k].id,parseFloat(obs[k][0])]).filter(x=>!isNaN(x[1])).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 if(!p.length)fail('ingen rente');const last=p[p.length-1][1];if(!(last>=0&&last<=15))fail('urimelig rente');
 let i=p.length-1;while(i>0&&p[i-1][1]===last)i--;const fra=i>0?p[i][0]:null;
 const M=D.marked||(D.marked={});if(M.styringsrente===last&&M.renteFra===fra)return false;
 const pf=String(last).replace('.',',');
 M.styringsrenteTekst=fra?`${pf} % gjeldende fra ${dLang(fra)}. Hentet automatisk fra Norges Bank.`:`Uendret det siste året. Hentet automatisk fra Norges Bank.`;
 M.styringsrente=last;M.renteFra=fra;return true}

const STEG=[['kvm-priser per kvartal',kvartal],['prisindeksen',indeks],['kommunetall',kommuner],['husleie',husleie],['styringsrenten',rente]];
/* Kjører alle stegene på D. Brukes både her og av den daglige jobben (oppdatering/hent.mjs). */
async function hentAlt(D){const nytt=[],feil=[];
 for(const [n,f] of STEG){const kopi=clone(D);try{if(await f(D))nytt.push(n)}catch(e){feil.push(n);for(const k in D)delete D[k];Object.assign(D,kopi);console.warn('Oppdatering',n,e)}}
 return{nytt,feil}}
window.MK_HENT=hentAlt;window.MK_VALID=valid;
let busy=false;
async function sjekk(force){if(busy)return;const last=ls.get(TK);if(!force&&last&&Date.now()-last.t<HOURS*3600e3){stamp();return}
 if(!navigator.onLine){ls.set(TK,{t:last?last.t:0,ok:false,off:true});stamp();return}
 busy=true;stamp('Ser etter nye tall …');
 const D=clone(window.MK_CUR),{nytt,feil}=await hentAlt(D);
 busy=false;
 if(nytt.length&&valid(D)){D.hentet=iso(new Date());ls.set(CK,{D});ls.set(TK,{t:Date.now(),ok:true,nytt,feil});location.reload();return}
 ls.set(TK,{t:Date.now(),ok:feil.length<STEG.length,feil,ingen:true,manuelt:!!force});stamp()}

/* ---- tekst øverst på siden ---- */
function stamp(msg){const el=document.getElementById('stamp');if(!el)return;const D=window.MK_CUR;if(!D)return;
 if(msg){el.textContent=msg;return}
 const s=ls.get(TK);let t='Tall oppdatert '+dLang(D.hentet);
 if(s&&s.t){const tid=new Date(s.t).toLocaleString('nb-NO',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  if(s.off)t+=' · ingen nettilgang nå';
  else if(!s.ok)t+=' · fikk ikke kontakt med SSB '+tid;
  else if(s.feil&&s.feil.length)t+=' · sjekket '+tid+' (noe manglet: '+s.feil.join(', ')+')';
  else t+=s.manuelt&&Date.now()-s.t<60e3?' · ingen nye tall akkurat nå':' · sjekket '+tid}
 el.textContent=t}
window.MK_STAMP=()=>stamp();
window.MK_SJEKK=f=>sjekk(f);
window.addEventListener('load',()=>{const b=document.getElementById('upd');if(b)b.onclick=()=>sjekk(true);setTimeout(()=>sjekk(false),1500)});
})();
