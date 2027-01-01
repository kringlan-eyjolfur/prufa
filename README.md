# Kringlan – prufusíða

Opinber GitHub Pages prufusíða fyrir `prufa.kringlan.is`.

## Markmið

`kringlan-eyjolfur/prufa` er örugg, afmörkuð test-síða fyrir að sanna verkflæði
frá GitHub Issue yfir skýútfærslu og PR að sannreyndum útgáfum.
Hún er ekki staging fyrir Forms, Ticket, Azure eða Cloudflare.

## Hýsingarstaðreyndir

- Repository: `kringlan-eyjolfur/prufa`
- Pages branch: `main`
- Pages source: repository root
- Custom domain: `prufa.kringlan.is`
- `CNAME`: verður alltaf `prufa.kringlan.is`
- Hýsing: GitHub Pages
- Útgáfa undir yfirferð: `v0.25`
- Númer sýnilegt í síðu: `v0.25`
- Source commit: birtur í síðunni út frá Pages build revision
- Lokapróf: `Nú er komið árið 2027`

Síðan er sjálfstæð HTML/CSS/JavaScript síða án smíðaskrefs, ytra API-kalls,
myndasafns, leturhýsingar, backend eða framleiðslulausnar.

## Virkni

- Lifandi klukka og íslensk dagsetning í `Atlantic/Reykjavik`.
- Aðgengileg stjórntæki, lyklaborðsfókus og ljós/dökk þema.
- Gagnvirkt „Útgáfupróf 0.25“ sannreynir klukku, dagsetningu og þema og sýnir PASS/FAIL ásamt keyrslutíma.
- Responsive stjórnborð fyrir 320 px og skjáborð.
- Sýnir „Nú er komið árið 2027“, útgáfu og source commit.

## OpenHands Cloud verkferli

1. Verk birtist sem opið GitHub Issue með `ready` og nákvæmlega einu `execution:`-merki.
2. OpenHands Cloud eða GitHub Copilot cloud agent forritar þegar verkefnið tilgreinir þann aðila.
3. Breytingar eru tengdar við Issue og skilað sem einn PR.
4. `Prufa CI` keyrir Microsoft Edge í GitHub Actions við 320 og 1440 px.
5. Yfirferð staðfestir commit, Actions run, hýsingarupplýsingar og útgáfutexta.
6. Sjálfvirka útgáfuhliðið sannreynir heimildir, CI og skráasvið, sameinar hæfa PR-a og staðfestir síðan GitHub Pages. Breytingar á `.github/` eða `AGENTS.md` eru aldrei sjálfvirkt sameinaðar.

Nánari kerfislýsing, ábyrgð, kostnaðarlás, release gates og rollback eru í
[`docs/cloud-test-system.md`](docs/cloud-test-system.md). OpenHands/Copilot
vinnureglur eru í [`AGENTS.md`](AGENTS.md).

## Prófanir í skýinu

`.github/workflows/prufa-ci.yml` notar Node.js 26 og Playwright með Microsoft
Edge. Prófið hindrar ytri netbeiðnir og staðfestir klukku yfir miðnætti, þemu
með mús og lyklaborði, PASS/FAIL og tíma útgáfuprófsins, villutilvik, focus,
overflow við 320/1440 px, reduced motion, útgáfunúmer, source commit og 2027-texta.

Skýprófið notar GitHub Actions. Það notar hvorki staðbundið Ollama, greidd
AI-API, Azure, Cloudflare né annað backend.

## Útgáfa og rollback

1. Yfirfara PR og græna GitHub Actions run.
2. Samþykkja PR handvirkt.
3. Sameina í `main` aðeins eftir útgáfusamþykki.
4. Staðfesta Pages build, HTTPS, `v0.25` og „Nú er komið árið 2027“ á léninu.
5. Við bilun opna rollback PR sem endurheimtir síðustu sannreyndu grænu útgáfu.
6. Breyta aldrei DNS eða `CNAME` sem hluta af rollback.
