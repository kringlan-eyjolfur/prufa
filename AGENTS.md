# AGENTS

## Tilgangur og routing

Þetta repository er einangruð prufusíða OpenHands fyrir `prufa.kringlan.is`.
Hún er ekki hluti af Forms, Ticket, Azure, Cloudflare eða framleiðslu Forms.

## Hvaða umhverfi tekur verkið

- **Sjálfgefið:** `execution:local-windows` — verkefnið fer á staðbundnu Windows
  OpenHands vélina eiganda.
- **Aðeins eftir beinan valkost:** `execution:openhands-cloud` — OpenHands Cloud
  tekur við. Hvorki Copilot né OpenHands má setja þetta label sjálfkrafa.
- `ready` sýnir að Issue er tilbúið, ekki hvar það keyrir.
- Ef bæði execution-label eru til, eða ekkert execution-label, skal vinna stöðvast
  sem `BLOCKED`; ekki giska á routing. Ný Issue-form setur alltaf eitt label.

## Obligatorískar reglur

1. Lestu opin Issues, PR, `README.md`, `docs/cloud-test-system.md` og `docs/auto-release.md` áður en vinna hefst.
2. Vinna áfram í opinni grein/PR ef sama verk er þegar í vinnslu; stofna ekki tvítekinn PR.
3. Vinna aðeins í umhverfi sem routing-label leyfir. Local verk keyrir á Windows
   OpenHands; Cloud verk keyrir í OpenHands Cloud eða GitHub Copilot Cloud.
4. Breyta ekki DNS eða `CNAME`; hýsingin er GitHub Pages.
5. Engin leyndarmál, token, greidd AI-þjónusta eða ný þjónusta/gjöld.
6. Keyra prófin í `.github/workflows/prufa-ci.yml` í GitHub Actions. Ekki fullyrða
   að próf standist án grænnar run-URL.
7. Sjálfvirk útgáfa gildir aðeins um þetta prufurepo.
8. Viðhalda útgáfunúmeri, source commit og „Nú er komið árið 2027“.

## PR-sönnun og lokaútgáfa

- PR vísar `Issue #N`, ekki closing keyword.
- Issue er `ready` með nákvæmlega einu execution-label.
- Grænt CI, óbreytt CNAME og leyfilegur diff virkja `auto-release.yml`.
- `blocked` label eða brotið gate stöðvar hana.
- Issue helst opið sem release-historía.
