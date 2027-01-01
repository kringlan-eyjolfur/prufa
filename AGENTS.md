# AGENTS

## Tilgangur
Einangruð prufusíða `prufa.kringlan.is` í `kringlan-eyjolfur/prufa`, hýst á GitHub Pages. GitHub hýsir kóða, Issues, PR og CI, en er ekki sjálfkrafa hýsing OpenHands.

## Skylduregla: KEYRSLULEIÐ
**Lesið `docs/execution-routing.md` fyrst.** Öll ný GitHub Issues, prompts og afhendingar til Claude, ChatGPT, Copilot eða OpenHands skulu skýrt tilgreina nákvæmlega eina keyrsluleið:
- `execution:local-windows`: OpenHands keyrir á Windows-vinnutölvu Eyjólfs. Local worker verður að vera virkur og staðfestur.
- `execution:openhands-cloud`: OpenHands Cloud keyrir í skýi og er tengt GitHub; það er ekki GitHub Pages eða GitHub Actions sjálft.

Skrifið hvar viðkomandi agent keyrir, hver forritar, hvernig GitHub Issue berst worker og hvernig móttaka og PR eru staðfest. GitHub Copilot cloud agent má forrita þegar verkefnið tilgreinir þá leið samkvæmt ákvörðun eiganda; annars forrita OpenHands á tilgreindri leið. Ef leið vantar eða merki stangast á, skilið `BLOCKED` og ekki giska. Issue þarf `ready` og nákvæmlega eitt `execution:`-merki; `oh-ready` eitt og sér ræsir ekki staðfestan worker. Ekki skipta yfir í greidda eða aðra leið án samþykkis.

## Vinnureglur
1. Lesið opin Issues, PR, README, `docs/execution-routing.md`, `docs/cloud-test-system.md` og `docs/auto-release.md` áður en vinna hefst.
2. Haldið áfram á fyrirliggjandi grein/PR fyrir sama verk; forðist tvíverknað.
3. Claude/ChatGPT: hönnun, greining og yfirferð. OpenHands á tilgreindri leið eða Copilot cloud agent þegar eigandi hefur valið það: forritun, prófanir, skjölun og PR. Copilot eitt lokar Issues.
4. Breytið ekki DNS eða `CNAME`; hýsing prufusíðunnar er GitHub Pages.
5. Engin leynigögn, token, óheimiluð ytri API-köll, greidd AI-þjónusta eða ný þjónusta/gjöld.
6. Keyrið `.github/workflows/prufa-ci.yml` í GitHub Actions. Engar fullyrðingar um græn próf án run-URL. Ekki prófa Firefox.
7. Sameining/útgáfa fylgir gildandi samþykktu release-gate; PR með breytingum á `.github/` eða `AGENTS.md` má aldrei sameinast sjálfvirkt. Sannreynið Pages og lifandi útgáfu, haldið rollback.
8. Útgáfunúmer, source commit og „Nú er komið árið 2027“ skulu sjást eftir viðeigandi breytingar.
9. PR vísar helst í `Issue #N`; útgáfuhliðið þekkir einnig `Closes/Fixes/Resolves #N` og opnar Issue aftur ef sjálfvirk sameining lokar því.

## Sönnunarkröfur
PR skal sýna: valda keyrsluleið og sannanlega móttöku, commit SHA og útgáfu, GitHub Actions run með 320/1440 px, engar óheimilaðar netbeiðnir, mús/lyklaborð/fókus, þema, klukku yfir miðnætti, óbreytt `CNAME` og skýra DONE/PARTIAL/BLOCKED stöðu.
