# Sjálfvirk prufuútgáfa

Þessi afmarkaða GitHub Pages síða notar sjálfvirka útgáfu. Reglan gildir aðeins
fyrir `kringlan-eyjolfur/prufa` og ekki fyrir Forms, Ticket eða önnur kerfi.

## Hvaða aðgerð ræsir útgáfu

1. Opin Issue er merkt `oh-ready`.
2. OpenHands/Copilot vinnur á `openhands/*` eða `copilot/*` grein.
3. PR tengir Issue með textanum `Issue #N`; þessi vísun lokar Issue ekki.
4. `Prufa CI` keyrir Microsoft Edge við 320 og 1440 px og verður `success`.
5. `Automatic release` keyrir sjálfkrafa, staðfestir hlið og squash-sameinar PR.
6. GitHub Pages deployar `main`.
7. `Verify Pages release` staðfestir útgáfu, build commit og 2027-texta á léninu.

Eftir að OpenHands Cloud hefur opnað PR þarf enginn handvirkur merge eða
útgáfu-skipun.

## Hörð gát

Sjálfvirk sameining stoppar ef:

- grein er ekki `openhands/*` eða `copilot/*`;
- PR er draft eða hefur ekki base `main`;
- PR head SHA passar ekki við grænu `Prufa CI` run;
- Issue er ekki opin eða hefur ekki `oh-ready`;
- PR er merkt `blocked`;
- `CNAME` breyttist;
- skrá utan leyfilegs prufusvæðis breyttist;
- PR er ekki mergeable eða fyrsta CI er ekki grænt.

Leyfilegt svæði er `index.html`, `browser.cjs`, README/AGENTS, `docs/`, Issue
forms og workflows. Síðan hefur enga Azure, Cloudflare, backend eða DNS breytingu.

## Pages-staðfesting og rollback

Pages build er release-run. Útgáfan telst tilbúin þegar Pages build og
`Verify Pages release` eru græn og `https://prufa.kringlan.is` sýnir rétt
útgáfunúmer, build SHA og „Nú er komið árið 2027“.

Við bila er sjálfvirkri útgáfu stopp og síðasta græna Pages útgáfa endurheimt með
sérstökum rollback PR. Engin DNS-breyting eða Issue-lokun á sér stað.
