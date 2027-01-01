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
`workflow_dispatch` á réttu greininni og sama `HEAD_SHA`. CI completion ræsir
gildandi sjálfvirka release-gate.

## Nauðsynlegar stillingar fyrir OpenHands

Repository secret:

- `LLM_API_KEY`: fyrirliggjandi samþykktur lykill fyrir OpenAI-samhæfan endapunkt.

Repository variables:

- `OPENHANDS_LLM_MODEL`: valið og samþykkt líkan;
- `OPENHANDS_LLM_BASE_URL`: valfrjáls base URL ef lykillinn notar annan endapunkt;
- `OPENHANDS_MAX_ITERATIONS`: 1–50, sjálfgefið 30;
- `OPENHANDS_MAX_OUTPUT_TOKENS`: 512–16000, sjálfgefið 6000;
- `OPENHANDS_MAX_BUDGET_USD`: stærra en 0 og mest 1.00, sjálfgefið 0.50.

Ef `LLM_API_KEY` eða `OPENHANDS_LLM_MODEL` vantar þarf ekki handvirka
GitHub Actions endurræsingu: Issue fær Copilot handoff og verður áfram í opnu,
rekjanlegu flæði. Enginn nýr API-lykill má bætast við án samþykkis eiganda.

GitHub Models er ekki nothæft vegna þess að þjónustan var lögð niður 30. júlí
2026.

## Öryggi og afmörkun

Workflow notar aðeins `GITHUB_TOKEN` fyrir Issue/PR-aðgerðir og OpenHands fær
ekki tokenið í umhverfi sínu. `LLM_API_KEY` er fjarlægður úr procesu umhverfinu
eftir að LLM hluturinn hefur verið smíðaður. `checkout` geymir ekki Git
skilríki. Workflow tekur raw Issue JSON sem gögn, ekki sem shell-kóða.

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
er þegar úthlutað. Ef branchinn er þegar til staðar er ekki skrifað yfir hana.
Notið `workflow_dispatch` með Issue-númeri sem eina örugga handvirka endurræsingu
fyrir samþykkta bilun.

Ný Issue ræsist af Issue-atburði án handvirkrar GitHub Actions keyrslu. Ef
OpenHands er ekki stillt, mistekst eða stöðvar óleyfilegar breytingar tekur
Copilot sjálfkrafa við.

## Sönnun og útgáfa

Hver keyrsla birtir OpenHands móttöku, handoff eða SDK-kostnað, changed-file
lista, run-slóð og PR-slóð. `Prufa CI` og gildandi sjálfvirka útgáfuhlið sjá svo
um próf, sameiningu og Pages staðfestingu. Workflow-skrár eru alltaf útilokaðar úr
sjálfvirkri sameiningu og þurfa eigendayfirferð.
