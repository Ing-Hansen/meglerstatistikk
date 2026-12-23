# Automatisk oppdatering av tall

GitHub-jobben `.github/workflows/oppdater-tall.yml` kjører hver dag ca. kl. 11.37 (12.37 om sommeren). Den henter nye tall, skriver `program/data.js` og `data.json`, og publiserer siden på nytt hvis noe er endret.

| Kilde | Tall | Status |
|---|---|---|
| SSB | Kvm-pris, prisindeks, kommuner, husleie | Automatisk |
| Norges Bank | Styringsrenten | Automatisk |
| Eiendom Norge | Snittpris, månedsendring, hittil i år, lagt ut | Automatisk |

Næringsindeksen (SSB 11574) og kommunehistorikken (SSB 06035) er avsluttede serier som stopper i 2024. Satser og regler i tekster, kalkulatorer og quiz må kontrolleres for hånd ved årsskiftet.

Feiler en kilde, eller ser tallene urimelige ut, beholdes de gamle og jobben blir rød i Actions.

## Eiendom Norge

Tallene leses fra teksten på [statistikksiden](https://eiendomnorge.no/boligprisstatistikk/). Endrer de oppsettet på siden, blir jobben rød og de gamle tallene står til skriptet er rettet.

[Bruksreglene](https://eiendomnorge.no/boligprisstatistikk/bruksregler) krever kildehenvisning, og skriftlig samtykke for annen viderebruk enn utdrag i media, kundebrev, analyser o.l.

Slå av hentingen ved å sette `EIENDOM_NORGE: nei` i `.github/workflows/oppdater-tall.yml`.

## Legge inn Eiendom Norge for hånd

Endre `marked.en` i `data.json`, og sett `hentet` til dagens dato. Jobben fører tallene videre til appen når filen er lagt på `main`.
