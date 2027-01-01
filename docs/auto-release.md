# Sjálfvirk prufuútgáfa

Þessi afmarkaða GitHub Pages síða notar sjálfvirka útgáfu. Reglan gildir aðeins
fyrir `kringlan-eyjolfur/prufa` og ekki fyrir Forms, Ticket eða önnur kerfi.

## Hvaða aðgerð ræsir útgáfu

1. Issue er opin, merkt `ready` og hefur nákvæmlega eitt gilt `execution:`-merki.
2. OpenHands Cloud eða GitHub Copilot cloud agent vinnur á `openhands/*` eða
   `copilot/*` grein samkvæmt leiðinni sem eigandi valdi.
3. PR vísar í nákvæmlega eitt Issue með `Issue #N` eða
   `Closes/Fixes/Resolves #N` (án tillits til há-/lágstafa).
4. `Prufa CI` keyrir release-gate próf og Microsoft Edge við 320 og 1440 px og
   verður `success`.
5. `Automatic release` bíður mest 5 mínútur ef PR-titill byrjar á `[WIP]`,
   staðfestir allar hliðar, keyrir `gh pr ready` og squash-merges með
   `--match-head-commit "$HEAD_SHA"`.
6. Workflow opnar Issue aftur ef merge lokaði henni, kallar svo sérstaklega á
   GitHub Pages build og staðfestir version, merge SHA og 2027-texta á
   `https://prufa.kringlan.is`.

Enginn handvirkur merge eða útgáfu-skipun þarf fyrir PR sem stenst allar hliðar.
PR með breytingum á workflowum eða `AGENTS.md` er alltaf hafnað af sjálfvirku
sameiningunni; eigandi sameinar slík PR handvirkt.

## Hörð gát

Sjálfvirk sameining stoppar ef:

- CI-keyrsla eða PR kemur úr öðru repository, eða grein er ekki
  `openhands/*` eða `copilot/*`;
- PR-titill byrjar enn á `[WIP]` eftir 5 mínútur eða base er ekki `main`;
- PR head SHA passar ekki við grænu `Prufa CI` run;
- breytingar eru tómar, PR eða Issue er `blocked`, Issue er lokuð, vantar `ready`
  eða er ekki með nákvæmlega eitt gilt `execution:`-merki;
- PR vísar ekki ótvírætt í eitt Issue;
- `CNAME` breyttist;
- skrá utan leyfilegs prufusvæðis breyttist (þ.m.t. öll `.github/` og `AGENTS.md`);
- PR er ekki mergeable eða fyrsta CI er ekki grænt.

`UNKNOWN` mergeable-staða er endurathuguð í allt að eina mínútu. Keyrslur utan
umfangs, án opins PR eða með úreltan head SHA eru hunsaðar án athugasemda.

Leyfilegt svæði er `index.html`, `browser.cjs`, `README.md` og `docs/`. Síðan
hefur enga Azure, Cloudflare, backend eða DNS breytingu.

## Pages-staðfesting og rollback

Pages bygging er ræst með `POST /repos/{owner}/{repo}/pages/builds` eftir merge.
Útgáfan telst tilbúin þegar `https://prufa.kringlan.is` sýnir rétt
útgáfunúmer, merge SHA og „Nú er komið árið 2027“. Workflow skrifar DONE eða
BLOCKED með Issue-tengli í Issue og PR.

Við bila er sjálfvirkri útgáfu stopp og síðasta græna Pages útgáfa endurheimt með
sérstökum rollback PR. Engin DNS-breyting á sér stað.
