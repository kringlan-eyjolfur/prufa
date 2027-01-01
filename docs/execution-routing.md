# Skylda: skýr keyrsluleið í öllum AI-verkbeiðnum

## Tvö aðskilin umhverfi

- **LOCAL WINDOWS**: Windows-vinnutölva Eyjólfs. Þar er staðbundið OpenHands (og eftir uppsetningu staðbundið Ollama). GitHub er verkefna- og kóðageymsla, ekki hýsing þessarar staðbundnu keyrslu. Móttaka Issues krefst virks local worker/polling og þarf að sannreyna með logs.
- **OPENHANDS CLOUD**: Aðskilin skýkeyrsla OpenHands tengd GitHub. Ekki kalla hana „OpenHands á Windows“ eða gera ráð fyrir að GitHub Pages/GitHub Actions hýsi sjálft OpenHands. Staðfesta raunverulega tengingu og trigger áður en fullyrt er að verk hafi verið tekið.
- **GITHUB**: Issues, greinar, PR, Actions CI og GitHub Pages fyrir prufa.kringlan.is. GitHub hýsir kóðann og síðuna; það jafngildir ekki staðfestingu á OpenHands worker.

## Ófrávíkjanleg regla fyrir ChatGPT, Claude, Copilot og aðra AI-aðila

Hvert Issue/prompt skal hafa sérstakan kafla **KEYRSLULEIÐ** sem tilgreinir:
1. `execution:local-windows` eða `execution:openhands-cloud` (nákvæmlega eina leið), eða `BLOCKED: execution route unspecified` ef ekki hefur verið valið.
2. **Hvar keyrir OpenHands?** Windows-vinnutölva Eyjólfs eða OpenHands Cloud tengt GitHub.
3. **Hver forritar?** OpenHands á þeirri leið; Claude/ChatGPT/Copilot sjá um greiningu, hönnun, yfirferð og samþykktir eftir verkefni.
4. **Hvernig er verkefnið afhent?** GitHub Issue, merki/trigger og staðfest móttaka með logg/athugasemd/PR.
5. **Hvernig er árangur staðfestur?** grein, PR, grænt CI, útgáfupróf og lifandi staðfesting þegar við á.

`oh-ready` eitt og sér sannar **ekki** að nokkur worker sé ræstur. Ekki skipta sjálfkrafa yfir í Cloud ef local er óvirkt, eða öfugt. Ekki nota greidda Cloud/API þjónustu án samþykkis.

## Sniðmát sem á að afrita í ný Issues

### KEYRSLULEIÐ (SKYLDA)
- Umhverfi: `execution:local-windows` / `execution:openhands-cloud` (velja eitt).
- OpenHands keyrir: [Windows-vinnutölva Eyjólfs / OpenHands Cloud tengt GitHub].
- Verkaskipting: [Claude/ChatGPT/Copilot: hönnun og úttekt]; [OpenHands: kóði, próf og PR].
- Afhending: GitHub Issue → skilgreindur trigger → staðfest OpenHands móttaka → PR.
- Sönnun: [móttökuskrá, CI-run, PR, Pages ef við á].
- Ef worker er óvirkur: `BLOCKED` með nákvæmri orsök, ekki þykjast hafa ræst hann.

## Öryggi og stjórnun
- Engar nýjar þjónustur eða greidd API án samþykkis.
- Ekki setja lykla í GitHub Issue, kóða eða annála.
- Enginn Firefox í sjálfvirkum prófum.
- Aðeins Microsoft Copilot lokar Issues; ekki nota `Closes #N` í PR.
- Gildandi samþykkt merge- og útgáfuhlið ráða. Ekki telja útgáfu lokið án lifandi les-/skrifstaðfestingar þar sem við á og möguleika á rollback.

## Núverandi prufuverk
- Issue #6: v0.25, þarf skýra keyrsluleið og sannanlega móttöku.
- Issue #8: greining á móttöku og leiðrétting, ekki gera ráð fyrir að `oh-ready` eitt og sér ræsi OpenHands.
- PR #5: tillögur um `execution:local-windows` sem sjálfgefið og `execution:openhands-cloud` aðeins með sérstöku vali. Sannreyna sameiningu áður en þessu er lýst sem virkri reglu í sjálfvirkni.
