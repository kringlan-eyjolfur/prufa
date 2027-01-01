# Kringlan – prufusíða

Opinber GitHub Pages prufusíða fyrir `prufa.kringlan.is`.

## Markmið

`kringlan-eyjolfur/prufa` er einangruð prófun OpenHands Cloud frá GitHub Issue,
ýfir skýútfærslu og PR, að sjálfvirkri útgáfu. Hún er ekki staging fyrir Forms,
Ticket, Azure eða Cloudflare.

## Hýsingarstaðreyndir

- Repository: `kringlan-eyjolfur/prufa`
- Pages branch/source: `main`, repository root
- Custom domain/CNAME: `prufa.kringlan.is`
- Hýsing: GitHub Pages
- Núverandi útgáfa: `v0.2.0`
- Source commit: birtur í síðunni út frá Pages build revision
- Lokapróf: `Nú er komið árið 2027`

Síðan er sjálfstæð HTML/CSS/JavaScript síða án smíðaskrefs, ytra API-kalls,
myndasafns, leturhýsingar, backend eða framleiðslulausnar.

## Sjálfvirkt OpenHands Cloud verkferli

1. Opin Issue er merkt `oh-ready`.
2. OpenHands Cloud/Copilot vinnur á `openhands/*` eða `copilot/*` grein.
3. PR tengir Issue með `Issue #N`; vísunin lokar Issue ekki.
4. `Prufa CI` keyrir Microsoft Edge við 320 og 1440 px.
5. `Automatic release` sameinar eftir grænt CI og hard gates.
6. GitHub Pages deployar `main`.
7. `Verify Pages release` staðfestir version, build commit og 2027-texta á léninu.

Eftir að einu sinni workflow samþykki hefur verið veitt, þarf ekkert handvirkt
merge eða útgáfu-skipun. Uppsetning er skráð í
[`docs/openhands-cloud-setup.md`](docs/openhands-cloud-setup.md), öryggi/innviðir í
[`docs/cloud-test-system.md`](docs/cloud-test-system.md) og release-gates í
[`docs/auto-release.md`](docs/auto-release.md).

## Prófanir í skýinu

`Prufa CI` notar Node.js 26 og Playwright með Edge. Það hindrar netbeiðnir og
staðfestir klukku yfir miðnætti, þema, mús/lyklaborð, focus, overflow, reduced
motion, útgáfu, source commit og 2027-texta. Enginn staðbundinn Ollama, greitt
AI-API, Azure, Cloudflare eða backend er notaður.

## Hard gates

Sjálfvirk sameining stenst aðeins ef Issue er opin og `oh-ready`, PR er mergeable,
head SHA samsvarar grænu CI, CNAME er óbreytt og skrár eru innan leyfilegs
prufusvæðis. `blocked` label eða hver brotin gát stöðvar útgáfu.

## Rollback

Við bilun opna sjálfvirka/lýsta rollback PR sem endurheimtir síðustu sannreyndu
grænu útgáfu. Hún fer í gegnum sömu CI- og release-gát. DNS/CNAME er óbreytt.
