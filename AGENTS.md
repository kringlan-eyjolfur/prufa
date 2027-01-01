# AGENTS

## Tilgangur
Einangruð prufusíða `prufa.kringlan.is` í `kringlan-eyjolfur/prufa`, hýst á GitHub Pages. GitHub hýsir kóða, Issues, PR og CI, en er ekki sjálfkrafa hýsing OpenHands.

## Skylduregla: KEYRSLULEIÐ
Lesið `docs/execution-routing.md` fyrst. Öll ný Issues, prompts og afhendingar skulu hafa nákvæmlega eina leið:
- `execution:local-windows`: sjálfgefið; OpenHands keyrir á Windows-vél eiganda.
- `execution:openhands-cloud`: aðeins þegar eigandi hefur valið Cloud sérstaklega.
- `ready` þýðir tilbúið, ekki hvar verkið keyrir.

Ef leið vantar eða bæði execution-merki eru til: skiljið `BLOCKED`, ekki giska. Enginn agent má búa til eða skipta um execution-merki án eiganda.

## Vinnureglur — kostnaður, einangrun og tvívinna
1. **Preflight er skylda.** Áður en breyting hefst: staðfestið repo, branch, hýsingu, custom domain/DNS, opin Issues, opin PR, execution routing, samþykki og hvort sama verk sé þegar í gangi.
2. **Routing fyrst.** `execution:local-windows` er sjálfgefið. Cloud aðeins eftir skýrri `execution:openhands-cloud` merkingu.
3. **Eitt Issue = eitt PR.** Héldið áfram á fyrirliggjandi grein/PR. Ekki stofna PR fyrir hliðstæðu eða sama verk. Ekki loka eða skipta gömlu verki í stað þess að afstemma það.
4. **Einn orkestrator.** Eitt aðalverk og einn framkvæmdaraðili skulu sjá um kóðabreytingu. Annað líkan má ekki endurskrifa sameinuð diff eða taka yfir án skýrrar afhendingar.
5. **Hámark tvær lagfæringar.** Sama villa fær að hámarki tvær lagfæringar. Ef hún er enn viðvarandi: hættið, skráið rót, staði og run/commit, merkið `BLOCKED` og skiptið um nálgun/eiganda.
6. **Actions keyra öll próf.** AI les og greinir GitHub Actions niðurstöður. Hann endurkeyrir ekki CI, Edge, build eða Pages próf staðbundið sem Actions keyrir.
7. **Kostnaðarlás.** Enginn greiddur model fallback, greiddur API key, Cloud addon eða quota-hækkun. Ef quota/key vantar: `BLOCKED`; ekki skipta á dýrara líkan.
8. **Ódýr leið fyrst.** Local Windows og ódýrt/selvkvikað líkan fyrir einföldar breytingar og skjöl. Keyrið dýrara líkan aðeins eftir tvær misheppnaðar tilraunir eða fyrir skilgreindan root-cause sem ódýra líkan leysti ekki.
9. **Opnar óaðgerðir eru hreinsaðar.** Ef gamall PR er komin út fyrir scope, aftan base eða tvítekin: búa til eitt cleanup Issue, afstemma við núverandi main og loka aðeins með skýrri eigandaákvörðun. Ekki eyða eða loka sjálfkrafa.
10. **Engar broad-endurlestrar.** Lestu aðeins skrár sem breytingin snertir, næsta CI, reviews og tengdar reglur. Ekki endurlesa allt repo.
11. Engin leynigögn, token í kóða, óheimiluð ytri API-köll, DNS/CNAME-breyting eða ný þjónusta/gjöld.
12. PR vísar `Issue #N`; ekki loka Issue án sérstakrar beiðni. `CNAME`, útgáfunúmer, build commit og „Nú er komið árið 2027“ haldast stöðug.
13. **Sjálfvirk Copilot-yfirferð á að vera slökkt (krafa eiganda 01.01.2027, vegna kostnaðar).** Ekki kveikja á „Automatic Copilot code review“, hvorki á aðganginum né í ruleset. Ekki biðja um Copilot-yfirferð nema eigandi biðji um hana fyrir það tiltekna PR, og þá „Lite“. Ekki hækka $0 þakið á AI-umframnotkun.

## Sönnunarkröfur
PR skal sýna: execution route og móttöku, preflight, tengt Issue/PR, head commit, GitHub Actions run, útgáfu, engar óheimilaðar netbeiðnir og skýra `DONE`/`PARTIAL`/`BLOCKED` stöðu. Aldrei fullyrða græn próf án run-URL.

## Núverandi cleanup
PR #5 og #7 eru opin og fyrirliggjandi eftireldri vinnu. Áður en ný vinna á sjálfvirkri útgáfu hefst skal eitt cleanup Issue afstemma hvort það á að uppfæra, taka saman, skipta út eða loka annaðhvort þeirra. Enginn annar vinnu-pól skal opna PR á meðan cleanup er óleyst.
