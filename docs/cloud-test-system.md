# OpenHands Cloud prufukerfi — prufa.kringlan.is

## Eigandi og afmörkun

Eigandi og útgáfuapprover: Eyjólfur Árnason. Hýsingaraðili: GitHub Pages.
Repository: `kringlan-eyjolfur/prufa`. Þetta er sérstaklega skýja-testkerfi fyrir
OpenHands, ekki kerfishluti Forms eða Ticket.

Kerfið sannreynir heilt verkferli:

GitHub Issue → tilgreindur skýjaagent → eigin grein → PR → GitHub Actions CI →
sjálfvirkt release gate → `main` → GitHub Pages → `prufa.kringlan.is`.

## Innviðir

| Hluti | Gildi | Stjórn/stadfesting |
|---|---|---|
| Source | `kringlan-eyjolfur/prufa` | GitHub |
| Default branch | `main` | GitHub |
| Hýsing | GitHub Pages | Pages settings |
| Pages source | `main`, repository root | Pages settings |
| Custom domain | `prufa.kringlan.is` | `CNAME` í root |
| Pages URL | `kringlan-eyjolfur.github.io/prufa` eða Pages custom domain | GitHub Pages |
| Tími | `Atlantic/Reykjavik` | `Intl.DateTimeFormat` |
| App | staðbundið HTML/CSS/JS | `index.html` |
| CI | GitHub Actions | `.github/workflows/prufa-ci.yml` |
| Vafri | Microsoft Edge | Playwright |
| Breiddir | 320 px og 1440 px | `browser.cjs` |

## Gagnaflæði

1. Síðan notar aðeins vafrann og `Date`/`Intl`; enginn backend tekur við gögnum.
2. Heppniskilaboð eru föst í síðunni og valið staðbundið; engin gögn eru send, vistuð eða lögð í cookie/localStorage.
3. CI notar statíska `index.html` með `page.setContent` og hindrar öll netverk.
4. GitHub Pages þjónustar sömu statísku skrár við útgáfu.

## OpenHands Cloud

Issue má innihalda eina afmarkaða kröfu, þarf `ready` og nákvæmlega eitt
`execution:`-merki. OpenHands Issue Runner staðfestir móttöku, keyrir OpenHands,
sleppir engum leyndarmálum í prompt eða logg og opnar PR. Ef samanstilling eða
raunlíkanakall vantar lýsir workflow `BLOCKED`; eigandi getur þá beðið tiltekinn
agent um að taka við því afmarkaða verki. Agent opnar PR en sameinar ekki sjálfur,
breytir ekki Pages/DNS og gefur ekki út.

Skyldir sönnunargögn:

- Issue og PR tengd;
- head commit SHA;
- GitHub Actions URL og niðurstaða;
- sjálfvirkt release-gate og Pages-build URL;
- próf við 320/1440 px;
- útgáfunúmer og 2027-texti;
- staða Pages og HTTPS eftir sameiningu;
- skýrt blocker ef raunheimild eða samþykki vantar.

## Öryggi og heimildir

- Engin leyndarmál í repository, issues, logs eða PR.
- Engir ytri API-köll frá síðunni.
- Engin óhæf `innerHTML` keyrslan; síða setur texta með `textContent`.
- `CNAME` er áfram `prufa.kringlan.is` og má ekki breyta í virkni-PR.
- OpenHands má lesa og skrifa source á feature branch samkvæmt GitHub App scope.
- OpenHands/Actions fær ekki heimild til að breyta DNS eða samstæðu GitHub Pages.

## Kostnaðar- og þjónustulás

Kerfið á að bæta engu gjaldi við:

- GitHub Pages eru núverandi hýsing;
- GitHub Actions er núverandi CI;
- ekkert Azure, Cloudflare, backend, database, leyndarmálatól eða greitt API;
- engin staðbundin Ollama/WSL2 keyrsla;
- engin ný third-party AI þjónusta.

Ef óvænt krafa bætir gjaldi, þjónustu, DNS-breytingu eða önnur leyndarmál við
verkefnið er þróun stöðvuð og PR merkt `BLOCKED` þar til Eyjólfur samþykkir.

## CI

`.github/workflows/prufa-ci.yml` keyrir:

1. checkout;
2. Node.js 26;
3. `playwright-core@1.66.1`;
4. Release-gate shell próf;
5. Microsoft Edge á GitHub runner þegar til staðar, annars uppsetning með allt
   að þremur tilraunum;
6. `node browser.cjs index.html`.

Prófið staðfestir:

- `v0.26`, „Útgáfupróf 0.26“, heppnishnapp og `Nú er komið árið 2027`;
- klukku og dagsetningu `Atlantic/Reykjavik`;
- miðnætti þegar dagur skipti;
- þema með mús/lyklaborði;
- PASS/FAIL og keyrslutíma útgáfuprófsins, þar á meðal villur í klukku og þema;
- öll 10 heppniskilaboð og aðgengi með mús, Enter og Space;
- `aria-live` birtingu, focus-visible og reduced motion;
- ekkert horizontal overflow við 320/1440 px;
- engar page errors eða network requests.

## Útgáfuhlið

Útgáfa er ekki tilbúin nema öll skilyrði standist:

- PR hefur `openhands/*` eða `copilot/*` grein, base `main`, breytist ekki eftir
  græna CI-run og titillinn byrji ekki á `[WIP]` (workflow bíður mest 5 mínútur);
- `Prufa CI` er grænt;
- Issue er opið, merkt `ready`, hefur nákvæmlega eitt gilt `execution:`-merki
  og er ekki `blocked`; PR er heldur ekki `blocked`;
- PR vísar í nákvæmlega eitt Issue með `Issue #N` eða
  `Closes/Fixes/Resolves #N` (há-/lágstafir skipta ekki máli);
- breytingar á `.github/`, `AGENTS.md`, `CNAME` eða tómt PR eru alltaf hafnað;
- PR er mergeable og aðeins heimilar skráarbreytingar eru í honum;
- workflow merkir draft PR ready, síðan squash-merges með staðfestum head SHA;
- ef Issue lokast vegna merge er hún opnuð aftur áður en Pages er staðfest;
- eftir merge biður workflow Pages um build og lifandi síða sýnir version, merge
  SHA og 2027-textann;
- HTTPS/CNAME eru enn óbreytt.

Breytingar á workflowum mega aldrei sameinast sjálfvirkt. PR fyrir venjulega
virkni sem breytir aðeins `index.html`, `browser.cjs`, `README.md` og `docs/`
getur sameinast þegar öll hlið standast.

## Rollback

1. Staðfesta síðasta græna `main` commit og Pages run.
2. Endurbyggja sömu commit með venjulegum rollback PR, ekki force push.
3. Bíða græns Pages build.
4. Staðfesta vef og HTTPS.
5. Skrá villu, root cause og notaðan rollback SHA í Issue/PR.
6. Ekki breyta DNS eða CNAME.

## Núverandi hindranir og sönnun

Fram að release-gate eru technical blockers aðeins það sem grænn CI eða Pages
sannprófun leiðir í ljós. GitHub `action_required` þýðir að workflow-keyrslan bíður
fyrstu skýjaskilyrðisins á eiganda samþykki; hún er ekki proof of passed tests.
