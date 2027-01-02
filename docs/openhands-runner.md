# OpenHands Issue-runner í GitHub Actions

## Leið og móttaka

`.github/workflows/openhands.yml` hlustar á opnun og merkingu Issues. Venjulegt
flæði ræsist aðeins þegar eigandi safnsins eða samþykktur Copilot-agentur stofnar
eða merkir Issue með `ready` og nákvæmlega einu `execution:openhands-cloud` merki.
Opna opinber netfang/óþekktir botar eru hafnaðir. Sama samhliða keyrsla getur ekki
orðið meira en ein fyrir hvert Issue.

OpenHands hleðst frá fastfestum `openhands-sdk==1.73.1` og
`openhands-tools==1.73.1`. Móttaka er ekki sönnuð af merki einu og sér: workflow
skrifar keyrsluslóð á Issue, reynir líkanakall í OpenHands, staðfestir breytingar
og opnar PR. Ef samanstilling vantar eða OpenHands mistekst, quota endist ekki
eða öryggisvörn hafnar breytingunum, er verkefninu sjálfkrafa úthlutað á GitHub
Copilot `@copilot`, sem heldur áfram útfærslu á sömu Issue. Þetta er áætluð
varaleið, ekki BLOCKED villutilvik.

PR sem OpenHands opnar er myndaður með repository `GITHUB_TOKEN`. Slíkt PR ræsir
ekki sjálfkrafa `pull_request` workflow, svo runnerinn ræsir `Prufa CI` skýrt með
`workflow_dispatch` á réttu greininni og sama `HEAD_SHA`. GitHub
ræsir ekki `workflow_run` eftir slíka keyrslu, svo runnerinn bíður eftir grænu CI og
ræsir `Automatic release` sjálfur. Öll útgáfuhlið eru athuguð þar eins og áður.

## Nauðsynlegar stillingar fyrir OpenHands

Repository secret:

- `LLM_API_KEY`: API-lykill úr Claude Console. Eigandi setur hann inn sjálfur.
- `OPENROUTER_API_KEY`: aðeins ef nota á OpenRouter. Má aldrei fara í `LLM_API_KEY`.

Stilling undir **Settings > Actions > General > Workflow permissions**:

- „Allow GitHub Actions to create and approve pull requests“ þarf að vera á, annars
  getur keyrslan ekki stofnað PR.

Repository variables:

- `OPENHANDS_LLM_MODEL`: samþykkt Claude-líkan, skrifað `anthropic/<líkan>`, eða
  ókeypis OpenRouter-líkan, skrifað `openrouter/<framleiðandi>/<líkan>:free`;
- `OPENHANDS_MAX_ITERATIONS`: 1–50, sjálfgefið 30;
- `OPENHANDS_MAX_OUTPUT_TOKENS`: 512–16000, sjálfgefið 6000;
- `OPENHANDS_MAX_BUDGET_USD`: stærra en 0 og mest 1.00, sjálfgefið 0.50.

Ef `LLM_API_KEY` eða `OPENHANDS_LLM_MODEL` vantar þarf ekki handvirka
GitHub Actions endurræsingu: Issue fær Copilot handoff og verður áfram í opnu,
rekjanlegu flæði. Enginn nýr API-lykill má bætast við án samþykkis eiganda.

### Skipta á milli Claude og OpenRouter

Aðeins `OPENHANDS_LLM_MODEL` ræður hvor þjónustan er notuð. Keyrslan fær bara lykil
þeirrar þjónustu. Greiddum OpenRouter-líkönum er hafnað. Líkanið þarf að styðja
verkfæri (tools). Engin sjálfvirk skipti verða á milli þjónustanna. Til að fara
aftur á Claude er gamla gildið sett í breytuna.

GitHub Models er ekki nothæft vegna þess að þjónustan var lögð niður 30. júlí
2026.

## Öryggi og afmörkun

Workflow notar aðeins `GITHUB_TOKEN` fyrir Issue/PR-aðgerðir og OpenHands fær
ekki tokenið í umhverfi sínu. `checkout` geymir ekki Git skilríki. Workflow tekur raw Issue JSON sem gögn, ekki sem shell-kóða.

`scripts/openhands-sandbox.sh` keyrir OpenHands sem notandann `openhands-agent`,
án sudo og með gervilykil. Raunverulegi lykillinn er aðeins í
`scripts/openhands_llm_proxy.py`, sem keyrir sem annar notandi og sendir
fyrirspurnir áfram til Claude API eða OpenRouter. Milliliðurinn leyfir aðeins valda líkanið,
telur kostnað og hafnar fyrirspurnum þegar `OPENHANDS_MAX_BUDGET_USD` er náð.
Síðasta fyrirspurnin getur farið lítillega yfir mörkin. Ef verð líkansins er
óþekkt fer keyrslan ekki af stað.

Eftir keyrslu ber `openhands_issue_runner.py --collect` skrárnar saman við hreint
eintak af `main` og afritar aðeins leyfðar breytingar. Git-saga og stillingar
OpenHands eru ekki notaðar, svo commit getur ekki falið breytingu.
`tests/openhands-sandbox.test.sh` sannreynir þetta í hverri CI-keyrslu.

OpenHands hefur aðeins heimild til að breyta `index.html`, `browser.cjs`,
`README.md`, `docs/` og `tests/`. Symlinks, skrár yfir 1 MB, `.github/`,
`AGENTS.md`, `CNAME`, lockfiles og umbreytingar á þjónustum stöðvast. Kóði er ekki
geymdur, púslaður eða útgefinn af runner; hann býr aðeins til eina `openhands/*`
grein og PR.

OpenHands task-stig hefur sitt eigið 17 mínútna timeout og diff-vörn 2 mínútna
timeout innan 25 mínútna jobs. Þannig hafa villu- og timeout-tilfell tíma til að
úthluta verkefninu á Copilot áður en jobið er hætt.

## Endurræsing og idempotency

Hvert Issue með PR eða núverandi Copilot úthlutun er ekki tekið aftur. Ný run með
sömu merkingu stöðvast ef opið eða lokað PR vísar í `Issue #N`, eða `Copilot`
er þegar úthlutað. Merkingar ræsa hvert Issue aðeins einu sinni: ef OpenHands hefur
þegar skráð móttöku, eða greinin `openhands/issue-N` er til, stöðvast keyrslan áður
en líkan er kallað. Ef branchinn er þegar til staðar er ekki skrifað yfir hana.
Notið `workflow_dispatch` með Issue-númeri sem eina örugga handvirka endurræsingu
fyrir samþykkta bilun.

Ný Issue ræsist af Issue-atburði án handvirkrar GitHub Actions keyrslu. Ef
OpenHands er ekki stillt, mistekst eða stöðvar óleyfilegar breytingar tekur
Copilot sjálfkrafa við.

## Sönnun og útgáfa

Hver keyrsla birtir OpenHands móttöku, handoff eða kostnað, changed-file
lista, run-slóð og PR-slóð. `Prufa CI` og gildandi sjálfvirka útgáfuhlið sjá svo
um próf, sameiningu og Pages staðfestingu. Workflow-skrár eru alltaf útilokaðar úr
sjálfvirkri sameiningu og þurfa eigendayfirferð.
