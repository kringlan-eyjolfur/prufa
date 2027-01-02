# v0.29 — Token-sparandi GitHub Actions stöðueftirlit

## Pilot og heimildir

Afmarkað við Issue [#28](https://github.com/kringlan-eyjolfur/prufa/issues/28), eina grein `codex/prufa-v0.29` og eitt PR sem vísar `Refs #28`. Einn handvalinn ChatGPT/Codex cloud-agent. Vaktarinn er ekki forritari, mergar ekki, ræsir hvorki nýja CI-keyrslu né AI, lokar ekki Issue og breytir ekki vernd. Engin ný þjónusta/API-lyklaskrá eða AI-köll. Engin OpenHands merki.

Workflow `Prufa status watch v0.29` keyrir við lok Prufa CI/Pages keyrslu og má endurkeyra handvirkt á main. **Workflow_run þarf að vera komið á default branch áður en skrifvirkni er prófanleg.** Sérstök eigandayfirferð/handvirk sameining workflow PR er skylda. Vaktari les eingöngu GitHub API og main checkout (github.sha); aldrei untrusted PR kóða/artifacts í skrifvirku job. Read-only PR CI keyrir fixtures. Heimildir: contents/actions/pull-requests read, issues write; engin merge/deploy/AI heimild.

## Framhaldsskrá

Ein bot-athugasemd með marker `prufa-status-watch:v0.29 issue:28`, uppfærð aðeins ef staðfest gögn breytast. Serialiserað concurrency-group; pending events mega falla saman því hver keyrsla les núverandi PR og authoritative runs. Sama run/SHA/attempt og sama staða = ekkert comment-write. Nýr head fær ekki gamalt PASS. Eins og fyrri CI þarf exact head, browser-job og öll skyldupróf; main CI og Pages build/deploy eru tengd exact release commit og sýnd sér. Óstaðfest er ekki PASS.

Sambærilegar lagfæringar eru ekki ágiskun út frá CI-fjölda. Agent/eigandi skráir við raunbreytingu á sama Issue stuttan checkpoint og, eftir að PR/head liggur fyrir, owner-authored marker:

```html
<!-- prufa-repairs:v1 pr=PR_NUMMER head=FULL_HEAD_SHA count=0 -->
```

Uppfæra count fyrir sama rót eftir staðfesta lagfæringu, setja nýjan marker á nýtt head og skrá rót/næsta skref. Vaktari tekur aðeins talningu sem eigandaaðgangur skráði fyrir nákvæman núverandi head. Vanti hana: óstaðfest. Vaktari sýnir FAIL og fallið job/step; agent les afmarkað job-logg fyrir rótarástæðu, ekki ráða hana af einu stöðugildi. Vaktari birtir ekki hrá logs/leynigögn.

Hámark 4 CI attempts á PR (run_attempt, ekki tvítelja sama run) og 2 sambærilegar lagfæringar. Við fall á mörkum eða fari yfir mörk: BLOCKED og næsta aðgerð eiganda; vaktari veldur aldrei fleiri CI keyrslum. Þetta er **stopp á sjálfvirku lagfæringar-/endurkeyrsluferli**, ekki leið til að slökkva á skylduprófum: handvirkt push kallar enn á venjulegt Prufa CI; vaktari lokar ekki GitHub og getur ekki hindrað mannlegt push. Á fjórða PASS má fara í heimilaða release-yfirferð, ekki ræsa fleiri próf án samþykkis. Dagsetning/ID í checkpoint kemur frá staðfestum atburðum, ekki núverandi klukku.

## Prófun og staðfesting

- PR CI keyrir `node --test tests/status-watch.test.cjs`, fixtures fyrir PASS/FAIL, stale/new SHA, endurtekningu, mismunandi run_attempt, 4/2, job evidence, PR/main/Pages, race/head og concurrency-config. Þetta sannar deterministic logic, ekki live failure eða write fyrr en workflow keyrir á main.
- Eftir eigandasameiningu: main Prufa CI og Pages á sama release SHA, watcher workflow-run, bot checkpoint á Issue #28 og raunveruleg afritunarvörn við endurtekinn watcher-atburð. Nota manual Run workflow á main ef Pages-atburður er ekki móttekinn; ekki keyra Prufa CI aftur að óþörfu. Vaktari segir MERGE/RELEASE, aldrei DONE.
- Afturvirkni: Edge 320/1440 og v0.29/live source-commit; afritunarhnappur og fyrri virkni óbreytt að öðru leyti.
- Live DONE er aðeins eftir sjálfstæða vafra-/útgáfustaðfestingu og rollback-viðmið. Síðasta góða v0.28: `63a0273da8ba4b1f465435d65b0b8b7ae264b90a`; eigandasamþykkt rollback PR, síðan CI/Pages/live. Ekki sjálfvirk rollback.
- Aðeins Microsoft Copilot lokar Issue. Ef Issue lokað eða PR óviðeigandi: engin skrif. Engin ný sjálfvirk sameining, engin Copilot review.
