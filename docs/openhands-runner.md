# OpenHands Issue-runner í GitHub Actions

## Leið og móttaka

`.github/workflows/openhands.yml` hlustar á opnun og merkingu Issues. Venjulegt
flæði ræsist aðeins þegar eigandi safnsins er höfundur Issue og setur `ready`
ásamt nákvæmlega einu `execution:openhands-cloud` merki. Sama samhliða keyrsla
getur ekki orðið meira en ein fyrir hvert Issue.

OpenHands hleðst frá fastfestum `openhands-sdk==1.73.1` og
`openhands-tools==1.73.1`. Móttaka er ekki sönnuð af merki einu og sér: workflow
skrifar keyrsluslóð á Issue, keyrir líkanakall í OpenHands, staðfestir breytingar
og opnar PR. Ef samanstilling, kostnaðarhlið eða líkanakall bilar, skrifast
`BLOCKED` með run-slóð og ekkert er gefið út.

## Nauðsynlegar stillingar

Repository secret:

- `LLM_API_KEY`: fyrirliggjandi samþykktur lykill fyrir OpenAI-samhæfan endapunkt.

Repository variables:

- `OPENHANDS_LLM_MODEL`: valið og samþykkt líkan, skylt;
- `OPENHANDS_LLM_BASE_URL`: valfrjáls base URL ef lykillinn notar annan endapunkt;
- `OPENHANDS_MAX_ITERATIONS`: 1–50, sjálfgef­ið 30;
- `OPENHANDS_MAX_OUTPUT_TOKENS`: 512–16000, sjálfgefið 6000;
- `OPENHANDS_MAX_BUDGET_USD`: stærra en 0 og mest 1.00, sjálfgefið 0.50.

GitHub Models er ekki nothæft vegna þess að þjónustan var lögð niður 30. júlí
2026. Enginn nýr API-lykill má bætast við án samþykkis eiganda.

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

## Endurræsing og idempotency

Hvert Issue með PR er ekki tekið aftur. Ný run með sömu merkingu stöðvast ef opið
ellegar lokað PR vísar í `Issue #N`. Ef branchinn er þegar til staðar er ekki
skrifað yfir hana. Notið `workflow_dispatch` með Issue-númeri sem eina örugga
handvirka endurræsingu fyrir bilun eða fyrri stöðu sem tapaðist.

Fyrsta keyrsla fyrir núverandi #13 krefst einnar handvirkrar útgáfu frá eiganda
eftir að workflow er sameinaður, því Issue-atburðurinn átti sér stað áður en
workflow var til á `main`. Næstu Issues ræsast af Issue-atburði án handvirkrar
GitHub Actions keyrslu.

## Sönnun og útgáfa

Hver keyrsla birtir OpenHands SDK-kostnað, changed-file lista, run-slóð og PR-slóð.
`Prufa CI` og gildandi sjálfvirka útgáfuhlið sjá svo um próf, sameiningu og Pages
staðfestingu. Workflow-skrár eru alltaf útilokaðar úr sjálfvirkri sameiningu og
þurfa sameiningu/eigendayfirferð í þessari PR.
