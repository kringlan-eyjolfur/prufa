# AGENTS

## Tilgangur

Þetta repository er einangruð prufusíða OpenHands Cloud fyrir `prufa.kringlan.is`.
Hún er ekki hluti af Forms, Ticket, Azure, Cloudflare eða framleiðslu Forms.

## Obligatorískar reglur

1. Lestu opin Issues, PR, `README.md`, `docs/cloud-test-system.md` og `docs/auto-release.md` áður en vinna hefst.
2. Vinna áfram í opinni grein/PR ef sama verk er þegar í vinnslu; stofna ekki tvítekinn PR.
3. Vinna aðeins í skýinu (OpenHands Cloud, GitHub Copilot Cloud eða GitHub Actions).
4. Breyta ekki DNS eða `CNAME`; hýsingin er `kringlan-eyjolfur/prufa` á GitHub Pages.
5. Engin leyndarmál, token, ytri API-köll, greidd AI-þjónusta eða ný þjónusta/gjöld.
6. Keyra prófin í `.github/workflows/prufa-ci.yml` í GitHub Actions. Ekki fullyrða að próf standist án grænnar run-URL.
7. Í þessari prufusíðu má útgáfa fara sjálfkrafa eftir hliðið í `auto-release.yml`; ekki beita því á önnur repositories.
8. Eftir breytingu skal útgáfunúmer, source commit og „Nú er komið árið 2027“ haldast sýnileg.

## Sönnunarkröfur

PR skal sýna:

- `Issue #N` fyrir opin Issue með `oh-ready` — ekki `Closes`, `Fixes` eða `Resolves`;
- commit SHA og útgáfu í síðunni;
- GitHub Actions run með 320 og 1440 px;
- enga ytri netbeiðni;
- músar- og lyklaborðspróf, fókus, responsive overflow, þema, klukku yfir miðnætti og reduced motion;
- óbreytt `CNAME`;
- skýran útgáfu- eða blocker-stöðu, ekki óstaðfesta staðhæfingu.

## Sjálfvirk lokaútgáfa

`auto-release.yml` keyrir eftir grænan `Prufa CI`, sannreynir hliðið, squash-sameinar
PR og lætur GitHub Pages deploya. `verify-pages.yml` staðfestir síðan lén,
útgáfunúmer, build commit og 2027-texta. `blocked` label eða brotið gate stöðvar hana.
Issues halda áfram opnum og verða skráning release-historíu.
