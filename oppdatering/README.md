# Automatisk oppdatering av tall

GitHub-jobben `.github/workflows/oppdater-tall.yml` kjører hver dag ca. kl. 11.37 (12.37 om sommeren). Den henter nye tall, skriver `program/data.js` og `data.json`, og publiserer siden på nytt hvis noe er endret.

| Kilde | Tall | Status |
|---|---|---|
| SSB | Kvm-pris, prisindeks, kommuner, husleie | Automatisk |
| Norges Bank | Styringsrenten | Automatisk |
| Eiendom Norge | Snittpris, månedsendring, hittil i år, lagt ut | Avslått, krever samtykke |

Næringsindeksen og kommunehistorikken (2002–2024) hentes ikke automatisk.

Feiler en kilde, eller ser tallene urimelige ut, beholdes de gamle og jobben blir rød i Actions.

## Slå på Eiendom Norge

[Bruksreglene](https://eiendomnorge.no/boligprisstatistikk/bruksregler) tillater utdrag i media, kundebrev, analyser o.l. med kildehenvisning, men krever skriftlig samtykke for annen viderebruk. Spør post@eiendomnorge.no først.

Når samtykket er på plass: Settings → Secrets and variables → Actions → Variables → ny variabel `EIENDOM_NORGE` med verdien `ja`.

## Legge inn Eiendom Norge for hånd

Endre `marked.en` i `data.json`, og sett `hentet` til dagens dato. Jobben fører tallene videre til appen når filen er lagt på `main`.
