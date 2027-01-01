# AGENTS

## Tilgangur
Einangruð prufusíða `prufa.kringlan.is` í `kringlan-eyjolfur/prufa`, hýst á GitHub Pages. GitHub hýsir kóða, Issues, PR og CI, en er ekki sjálfkrafa hýsing OpenHands.

## Skylduregla: KEYRSLULEIÐ
Lesið `docs/execution-routing.md` fyrst. **Aðgreinið sjálfvirk OpenHands-verk frá verkefnum sem eigandi afhendir handvirkt til Claude Code eða ChatGPT/Codex.**

**A. OpenHands-verk:** Nota nákvæmlega eina leið:
- `execution:local-windows`: sjálfgefið fyrir OpenHands á Windows-vél eiganda.
- `execution:openhands-cloud`: aðeins þegar eigandi velur OpenHands Cloud sérstaklega.
- `ready` þýðir tilbúið, ekki hvar verkið keyrir.
Ef OpenHands-leið vantar eða bæði merki eru til: `BLOCKED`; ekki giska. Enginn agent má búa til eða skipta um execution-merki án eiganda.

**B. Handvirk Claude Code / ChatGPT-Codex verkefni (bindandi undantekning):**
- Þegar eigandi velur sjálfur Claude Code eða ChatGPT/Codex til forritunar á Issue, **á EKKI að bæta `execution:local-windows`, `execution:openhands-cloud` eða öðru OpenHands-merki við Issue, prompt, afhendingu eða PR**. Ekki krefjast þessara merkja fyrir handvirka vinnu þessara tveggja aðila.
- Skráið í staðinn **framkvæmdaraðila** (Claude Code eða ChatGPT/Codex), **raunverulegt umhverfi** (desktop local/cloud eftir vali eiganda), staðfestingu á móttöku og PR.
- Einn valinn agent vinnur verkið. Engin sjálfvirk OpenHands-ræsing eða breyting á framkvæmdaraðila. Handvirkt val eiganda gengur framar sjálfgefnu OpenHands-routing en ekki öðrum öryggis- eða útgáfureglum.
- **Skylduskil við lok eða stöðvun:** Framkvæmdaraðili skal bæði (1) svara eiganda í sama chat-samtali og (2) skrifa athugasemd á viðkomandi GitHub Issue. Í báðum skilum skal koma fram: hver vann verkið, líkan og umhverfi, DONE/PARTIAL/BLOCKED, hvað var gert, PR, commit, CI-slóð og niðurstaða, lifandi útgáfa eða óútgefið, hvað stendur eftir, **raunveruleg token-notkun og kostnaður** samkvæmt reglum hér að neðan. Ekki telja chat-svar eitt og sér fullnægjandi Issue-skil.
- **Token og kostnaður:** Skráið mælda input-, output- og cached-tokena (ef aðgreining er tiltæk), heildarfjölda tokena, gjaldmiðil og raunverulegan kostnað ef þjónustan birtir hann. Ef aðeins áætlun er tiltæk skal merkja hana skýrt `áætlað`, með forsendum/verðskrá og hvort áskrift eða API-gjald á við. Ef gögn eru ekki tiltæk skal skrifa `ómælt` fyrir token og/eða `óþekktur kostnaður` fyrir kostnað; aldrei búa til tölur eða jafna token-notkun við reikningsfærðan kostnað. Ekki birta API-lykla eða önnur leyndarmál.
- Ef agent hefur ekki heimild/tengingu til að skrifa GitHub-athugasemd eða svara í chat skal hann tilkynna það skýrt í þeim farvegi sem er tiltækur og skila tilbúnum texta fyrir hinn; ekki fullyrða að tilkynning hafi verið send.

## Vinnureglur — kostnaður, einangrun og tvívinna
1. **Preflight er skylda.** Áður en breyting hefst: staðfestið repo, branch, hýsingu, custom domain/DNS, opin Issues, opin PR, valinn framkvæmdaraðila, samþykki og hvort sama verk sé þegar í gangi.
2. **Routing fyrst.** OpenHands-leiðir gilda aðeins fyrir OpenHands-verk. Fyrir handvirkt val á Claude Code eða ChatGPT/Codex gildir undantekning B hér að ofan.
3. **Eitt Issue = eitt PR.** Héldið áfram á fyrirliggjandi grein/PR. Ekki stofna PR fyrir hliðstæðu eða sama verk. Ekki loka eða skipta gömlu verki í stað þess að afstemma það.
4. **Einn orkestrator.** Eitt aðalverk og einn framkvæmdaraðili skulu sjá um kóðabreytingu. Annað líkan má ekki endurskrifa sameinuð diff eða taka yfir án skýrrar afhendingar.
5. **Hámark tvær lagfæringar.** Sama villa fær að hámarki tvær lagfæringar. Ef hún er enn viðvarandi: hættið, skráið rót, staði og run/commit, merkið `BLOCKED` og skiptið um nálgun/eiganda.
6. **Actions keyra öll próf.** AI les og greinir GitHub Actions niðurstöður. Hann endurkeyrir ekki CI, Edge, build eða Pages próf staðbundið sem Actions keyrir.
7. **Kostnaðarlás.** Enginn greiddur model fallback, greiddur API key, Cloud addon eða quota-hækkun. Ef quota/key vantar: `BLOCKED`; ekki skipta á dýrara líkan.
8. **Ódýr leið fyrst.** Ódýrt líkan fyrir einfaldar breytingar og skjöl. Keyrið dýrara líkan aðeins eftir tvær misheppnaðar tilraunir eða fyrir skilgreindan root-cause sem ódýra líkan leysti ekki.
9. **Opnar óaðgerðir eru hreinsaðar.** Ef gamall PR er komin út fyrir scope, aftan base eða tvítekin: búa til eitt cleanup Issue, afstemma við núverandi main og loka aðeins með skýrri eigandaákvörðun. Ekki eyða eða loka sjálfkrafa.
10. **Engar broad-endurlestrar.** Lestu aðeins skrár sem breytingin snertir, næsta CI, reviews og tengdar reglur. Ekki endurlesa allt repo.
11. Engin leynigögn, token í kóða, óheimiluð ytri API-köll, DNS/CNAME-breyting eða ný þjónusta/gjöld.
12. PR vísar `Issue #N`; ekki loka Issue án sérstakrar beiðni. `CNAME`, útgáfunúmer, build commit og „Nú er komið árið 2027“ haldast stöðug.
13. **Sjálfvirk Copilot-yfirferð á að vera slökkt (krafa eiganda 01.01.2027, vegna kostnaðar).** Ekki kveikja á „Automatic Copilot code review“, hvorki á aðganginum né í ruleset. Ekki biðja um Copilot-yfirferð nema eigandi biðji um hana fyrir það tiltekna PR, og þá „Lite“. Ekki hækka $0 þakið á AI-umframnotkun.

## Sönnunarkröfur
PR skal sýna: valinn agent og raunverulega keyrslu/móttöku, preflight, tengt Issue/PR, head commit, GitHub Actions run, útgáfu, engar óheimilaðar netbeiðnir og skýra `DONE`/`PARTIAL`/`BLOCKED` stöðu. Aldrei fullyrða græn próf án run-URL.
