/* Daglig jobb: henter nye tall og skriver program/data.js og data.json.
   Bruker de samme reglene og kontrollene som appen (program/oppdater.js). Avslutter med kode 1 hvis en kilde feilet. */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {eiendomNorge} from './eiendomnorge.mjs';
const rot=new URL('../',import.meta.url),fil=n=>new URL(n,rot),les=n=>readFileSync(fil(n),'utf8');
const JS='program/data.js',JSN='data.json',ST='oppdatering/status.json';

/* prøv tre ganger før en kilde regnes som nede */
const hent=globalThis.fetch;
globalThis.fetch=async(u,o)=>{for(let i=1;;i++){try{const r=await hent(u,{...o,signal:AbortSignal.timeout(30000)});if(r.status<500&&r.status!==429||i===3)return r}catch(e){if(i===3)throw e}
 await new Promise(s=>setTimeout(s,i*5000))}};

const window={addEventListener(){}};
const ctx=vm.createContext({window,fetch:globalThis.fetch,console,localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:()=>null},navigator:{onLine:true},setTimeout});
const js=les(JS);
vm.runInContext(js,ctx);vm.runInContext(les('program/oppdater.js'),ctx);
const plain=o=>JSON.parse(JSON.stringify(o));

/* start fra den nyeste av de to filene, så en opplastet data.json også kommer med */
let D=plain(window.MK_DATA);
const opp=JSON.parse(les(JSN));
if(window.MK_VALID(opp)&&opp.hentet>=D.hentet)D=opp;
const {nytt,feil}=await window.MK_HENT(D);
if(process.env.EIENDOM_NORGE==='ja'){try{if(await eiendomNorge(D))nytt.push('boligpriser fra Eiendom Norge')}catch(e){feil.push('Eiendom Norge');console.warn(e.message)}}

const idag=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo'}).format(new Date());
if(!window.MK_VALID(D)){console.error('Datasettet er ugyldig. Ingenting er skrevet.');process.exit(1)}
if(nytt.length)D.hentet=idag;
const tekst=JSON.stringify(D);
if(tekst!==JSON.stringify(window.MK_DATA)){
 const linjer=js.split('\n'),i=linjer.findIndex(l=>l.startsWith('window.MK_DATA='));
 if(i<0)throw new Error('Fant ikke MK_DATA i '+JS);
 linjer[i]='window.MK_DATA='+tekst+';';writeFileSync(fil(JS),linjer.join('\n'))}
if(tekst!==les(JSN).trim())writeFileSync(fil(JSN),tekst);

/* GitHub slår av tidsstyrte jobber etter 60 dager uten endringer i repoet. Månedlig livstegn hindrer det. */
const sist=existsSync(fil(ST))?JSON.parse(les(ST)).livstegn:'2000-01-01';
if((Date.parse(idag)-Date.parse(sist))/864e5>=30)writeFileSync(fil(ST),JSON.stringify({livstegn:idag})+'\n');

console.log('Nye tall:',nytt.join(', ')||'ingen');
if(feil.length){console.error('Feilet:',feil.join(', '));process.exitCode=1}
