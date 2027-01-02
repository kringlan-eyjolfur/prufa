# v0.30 — Token-sparandi GitHub Actions stöðueftirlit

## Pilot og heimildir

Afmarkað við Issue [#29](https://github.com/kringlan-eyjolfur/prufa/issues/29), eina grein `codex/prufa-v0.30` og eitt PR sem vísar `Refs #29`. Einn handvalinn ChatGPT/Codex cloud-agent samkvæmt eigandaákvörðun 02.01.2027. v0.29 var raunverulega virk fyrir Issue #28; þessi lágmarksbreyting færir virka pilotinn yfir á #29, varðveitir sögulegt bot-checkpoint #28 og takmarkar nýjar skrifaðgerðir við #29. Engin Claude-prófun er fullyrt. Vaktarinn er ekki forritari, mergar ekki, ræsir hvorki nýja CI-keyrslu né AI, lokar ekki Issue og breytir ekki vernd. Engin ný þjónusta/API-lyklaskrá eða AI-köll. Engin OpenHands merki.

Workflow `Prufa status watch v0.30` keyrir við lok Prufa CI/Pages keyrslu og má endurkeyra handvirkt á main. **Workflow_run þarf að vera komið á default branch áður en skrifvirkni er prófanleg.** Fyrir fyrstu rollover-sameiningu skráir agent PR/head/CI í #29 handvirkt; nýja workflowið getur ekki tekið við eldra PR-eventi fyrir sameiningu. Eftir merge les það authoritative PR CI, main CI og Pages fyrir rétt SHA. Þetta er ekki sjálfvirk endurræsing agents. Sérstök eigandayfirferð/handvirk sameining workflow PR er skylda. Vaktari les eingöngu GitHub API og main checkout (github.sha); aldrei untrusted PR kóða/artifacts í skrifvirku job. Read-only PR CI keyrir fixtures. Heimildir: contents/actions/pull-requests read, issues write; engin merge/deploy/AI heimild.

## Framhaldsskrá

Ein bot-athugasemd með marker `prufa-status-watch:v0.30 issue:29`, uppfærð aðeins ef staðfest gögn breytast. Serialiserað concurrency-group; pending events mega falla saman því hver keyrsla les núverandi PR og authoritative runs. Sama run/SHA/attempt og sama staða = ekkert comment-write. Nýr head fær ekki gamalt PASS. Eins og fyrri CI þarf exact head, browser-job og öll skyldupróf; main CI og Pages build/deploy eru tengd exact release commit og sýnd sér. Óstaðfest er ekki PASS.

Sambærilegar lagfæringar eru ekki ágiskun út frá CI-fjölda. Agent/eigandi skráir við raunbreytingu á sama Issue stuttan checkpoint og, eftir að PR/head liggur fyrir, owner-authored marker:

```html
<!-- prufa-repairs:v1 pr=PR_NUMMER head=FULL_HEAD_SHA count=0 -->
```

Uppfæra count fyrir sama rót eftir staðfesta lagfæringu, setja nýjan marker á nýtt head og skrá rót/næsta skref. Vaktari tekur aðeins talningu sem eigandaaðgangur skráði fyrir nákvæman núverandi head. Vanti hana: óstaðfest. Vaktari sýnir FAIL og fallið job/step; agent les afmarkað job-logg fyrir rótarástæðu, ekki ráða hana af einu stöðugildi. Vaktari birtir ekki hrá logs/leynigögn.

Hámark 4 CI attempts á PR (run_attempt, ekki tvítelja sama run) og 2 sambærilegar lagfæringar. Við fall á mörkum eða fari yfir mörk: BLOCKED og næsta aðgerð eiganda; vaktari veldur aldrei fleiri CI keyrslum. Þetta er **stopp á sjálfvirku lagfæringar-/endurkeyrsluferli**, ekki leið til að slökkva á skylduprófum: handvirkt push kallar enn á venjulegt Prufa CI; vaktari lokar ekki GitHub og getur ekki hindrað mannlegt push. Á fjórða PASS má fara í heimilaða release-yfirferð, ekki ræsa fleiri próf án samþykkis. Dagsetning/ID í checkpoint kemur frá staðfestum atburðum, ekki núverandi klukku.

## Prófun og staðfesting

- PR CI keyrir `node --test tests/status-watch.test.cjs`, fixtures fyrir PASS/FAIL, stale/new SHA, endurtekningu, mismunandi run_attempt, 4/2, job evidence, PR/main/Pages, race/head, concurrency-config og einangrun #28/eldri greinar/marker. Þetta sannar deterministic logic, ekki live failure eða write fyrr en workflow keyrir á main.
- Eftir eigandasameiningu: main Prufa CI og Pages á sama release SHA, watcher workflow-run, bot checkpoint á Issue #29 og tvítekningavörn úr skylduprófunum. Nota raunverulegan viðbótaratburð ef hann kemur náttúrulega; ekki ræsa valkvæða endurkeyrslu eingöngu til að sanna sama óbreytta atburð þegar fixtures og bot-checkpoint standast. Nota manual Run workflow á main aðeins ef Pages-atburður er ekki móttekinn og checkpoint vantar; ekki keyra Prufa CI aftur að óþörfu. Vaktari segir MERGE/RELEASE, aldrei DONE.
- Afturvirkni: Edge 320/1440 og v0.30/live source-commit; afritunarhnappur og fyrri virkni óbreytt að öðru leyti.
- Live DONE er aðeins eftir sjálfstæða vafra-/útgáfustaðfestingu og rollback-viðmið. Síðasta góða v0.29: `61e3e251aeab2c08d01ac90f96871382f8a1b95f`; eigandasamþykkt rollback PR, síðan CI/Pages/live. Ekki sjálfvirk rollback.
- Aðeins Microsoft Copilot lokar Issue. Ef Issue lokað eða PR óviðeigandi: engin skrif. Engin ný sjálfvirk sameining, engin Copilot review.
