/* Leser månedstallene fra Eiendom Norges statistikkside.
   Slås av og på med EIENDOM_NORGE i .github/workflows/oppdater-tall.yml. Kaster feil hvis noe er uklart, så gamle tall beholdes. */
const URL_EN='https://eiendomnorge.no/boligprisstatistikk/';
const MND=['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember'];
const krev=(m,t)=>{if(!m)throw new Error('Eiendom Norge: fant ikke '+t);return m};
const heltall=s=>+s.replace(/[^\d]/g,'');
const nr=(m,aar)=>+aar*12+MND.indexOf(m);

export function tolk(html){
 const t=html.replace(/<(script|style)[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;|&#160;|&#xa0;/gi,' ').replace(/&aring;/g,'å').replace(/&oslash;/g,'ø').replace(/\s+/g,' ');
 const M=MND.join('|');
 const nokkel=l=>{const v=+krev(t.match(new RegExp('([-−–]?\\d+(?:[.,]\\d+)?) % '+l)),`«${l}»`)[1].replace(/[−–]/,'-').replace(',','.');
  if(!(Math.abs(v)<=30))throw new Error('Eiendom Norge: urimelig «'+l+'»');return v};
 const [,mnd,aar]=krev(t.match(new RegExp(`Boligprisene [^.]*? i (${M}) (20\\d\\d)`)),'måned');
 const pris=krev(t.match(new RegExp(`Gjennomsnittsprisen for en bolig i Norge var ([\\d .]+) kroner ved utgangen av (${M})`)),'snittpris');
 const ut=krev(t.match(new RegExp(`I (${M}) ble det lagt ut ([\\d .]+) boliger for salg i Norge`)),'lagt ut for salg');
 if(pris[2]!==mnd||ut[1]!==mnd)throw new Error('Eiendom Norge: tallene gjelder ulike måneder');
 return{maned:mnd[0].toUpperCase()+mnd.slice(1)+' '+aar,snittpris:heltall(pris[1]),
  endringMnd:nokkel('Nominell prisendring siste måned'),sesongjustert:nokkel('Prisendring korrigert for sesongvariasjoner'),
  hittilIAr:nokkel('Prisutvikling hittil i år'),lagtUt:heltall(ut[2]),kilde:'Eiendom Norge, FINN og Eiendomsverdi AS',auto:true}}

/* true hvis D fikk nye tall */
export function brukTall(D,ny){const g=D.marked.en,p=s=>{const [m,a]=s.toLowerCase().split(' ');return nr(m,a)};
 const d=p(ny.maned)-p(g.maned);if(d<0||d===0&&g.auto)return false;   /* samme måned: bare hvis tallet var lagt inn for hånd */
 if(Math.abs(ny.snittpris/g.snittpris-1)>.15)throw new Error('Eiendom Norge: snittprisen endret seg mer enn 15 %');
 if(!(ny.lagtUt>100&&ny.lagtUt<50000))throw new Error('Eiendom Norge: urimelig antall lagt ut');
 D.marked.en=ny;return true}

export async function eiendomNorge(D){const r=await fetch(URL_EN);if(!r.ok)throw new Error('Eiendom Norge: '+r.status);
 return brukTall(D,tolk(await r.text()))}
