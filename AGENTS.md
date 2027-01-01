# AGENTS

## Tilgangur

Þetta repository er einangruð prufusíða OpenHands Cloud fyrir `prufa.kringlan.is`.
Hún er ekki hluti af forms, Ticket, Azure, Cloudflare eða framleiðslu Forms.

## Obligatorískar reglur

1. Lestu opin Issues, PR, `README.md` og `docs/cloud-test-system.md` áður en vinna hefst.
2. Vinna áfram í opinni grein/PR ef sama verk er þegar í vinnslu; stofna ekki tvítekinn PR.
3. Vinna aðeins í skýinu (OpenHands Cloud, GitHub Copilot Cloud eða GitHub Actions).
4. Breyta ekki DNS eða `CNAME`; hýsingin er `kringlan-eyjolfur/prufa` á GitHub Pages.
5. Engin leyndarmál, token, ytri API-köll, greidd AI-þjónusta eða ný þjónusta/gjöld.
6. Keyra prófin í `.github/workflows/prufa-ci.yml` í GitHub Actions. Ekki fullyrða að próf standist án grænnar run-URL.
7. Sameina ekki PR, loka ekki Issue og gefa ekki opinberlega út án útgáfu-samþykki Eyjólfs.
8. Eftir umbeðin breytingu skal útgáfunúmer og `Nú er komið árið 2027` halda áfram að sjást.

## Sönnunarkröfur

PR skal sýna:

- commit SHA og útgáfu í síðunni;
- GitHub Actions run með 320 og 1440 px;
- no external network requests;
- músa- og lyklaborðspróf, fókus, responsive overflow, þema, klukku yfir miðnætti;
- óbreytt `CNAME`;
- skýran útgáfu- eða blocker-stöðu, ekki óstaðfesta staðhæfingu.

## Lokaútgáfa

Eftir samþykki er `main` gefin út sjálfkrafa af GitHub Pages. Staðfesta síðasta
Pages build, HTTPS og sýnilegt `v0.2.0`. Ef útgáfa bilar skal endurheimta síðasta
heila commit á `main`; ekki breyta DNS.
