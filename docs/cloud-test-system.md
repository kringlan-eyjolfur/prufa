# OpenHands Cloud prufukerfi — prufa.kringlan.is

## Eigandi og afmörkun

Eigandi og útgáfuapprover: Eyjólfur Árnason. Hýsingaraðili: GitHub Pages.
Repository: `kringlan-eyjolfur/prufa`. Þetta er sérstaklega skýja-testkerfi fyrir
OpenHands, ekki kerfishluti Forms eða Ticket.

Kerfið sannreynir heilt verkferli:

GitHub Issue → OpenHands Cloud → eigin grein → PR → GitHub Actions CI →
mannlegt samþykki → `main` → GitHub Pages → `prufa.kringlan.is`.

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
2. Engin notendagögn eru send, vistuð eða lögð í cookie/localStorage.
3. CI notar statíska `index.html` með `page.setContent` og hindrar öll netverk.
4. GitHub Pages þjónustar sömu statísku skrár við útgáfu.

## OpenHands Cloud

Issue má innihalda eina afmarkaða kröfu. OpenHands Cloud vinnur í sérstakri grein
og skráir niðurstöðu í PR. GitHub Copilot Cloud má fylgja sömu reglunni en má ekki
opna tvítekinn PR. OpenHands Cloud hefur ekki heimild til að sameina, loka Issue,
breyta Pages/DNS eða gefa út.

Skyldir sönnunargögn:

- Issue og PR tengd;
- head commit SHA;
- GitHub Actions URL og niðurstaða;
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
4. Microsoft Edge í GitHub runner;
5. `node browser.cjs index.html`.

Prófið staðfestir:

- `v0.25`, „Útgáfupróf 0.25“ og `Nú er komið árið 2027`;
- klukku og dagsetningu `Atlantic/Reykjavik`;
- miðnætti þegar dagur skipti;
- þema með mús/lyklaborði;
- PASS/FAIL og keyrslutíma útgáfuprófsins, þar á meðal villur í klukku og þema;
- focus-visible;
- ekkert horizontal overflow við 320/1440 px;
- reduced motion;
- engar page errors eða network requests.

## Útgáfuhlið

Útgáfa er ekki tilbúin nema öll skilyrði standist:

- PR inniheldur aðeins afmarkaðan v0.25 umfang;
- `Prufa CI` er grænt;
- yfirferð hefur engin óleyst öryggis-, heimildar- eða gagnatap-atriði;
- Eyjólfur samþykkir sameiningu og útgáfu;
- eftir sameiningu er Pages build grænn;
- `https://prufa.kringlan.is` sýnir `v0.25` og 2027-textann;
- HTTPS/CNAME eru enn óbreytt.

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
