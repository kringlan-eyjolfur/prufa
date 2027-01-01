# RTK — online-only prufa

## Hvað er virkt

- RTK **OSS v1.4.0** (Apache-2.0) fyrir Linux x86_64, ekki aðra vöru með sama nafni. Release og SHA-256 eru pinnuð; uppsetningin hafnar röngu archive.
- Sjálfstætt workflow **RTK cloud pilot** á GitHub-hosted Ubuntu. Keyrir við PR sem breytir RTK-skrám og handvirkt úr Actions eftir merge. Prófar RTK fyrir Git skipanir; skrifar byte-mælingar í Job Summary og geymir full/þjappað úttak í CI loggi. Öll venjuleg Prufa CI próf halda áfram óbreytt.
- Engin Pro þjónusta, proxy, API-lykill, ný áskrift, Windows vél eða breyting á Pages/DNS. Telemetry er óvirkt, engir AI-kallar. Ekki kveikja á öðrum pipeline eða sjálfvirku Copilot review.

## Setja RTK í runtime skýjaagents

**GitHub Actions uppsetningin ein og sér sparar ekki token í Codex/Claude.** Agentinn þarf að keyra RTK í sama skýjaumhverfi þar sem skipanir hans fara fram. Eftir merge þarf að tengja þetta script við hverja skýjauppsetningu sem á að nota RTK.

Í Linux x86_64 setup-fasa agentins, úr repo-rót (kallar eingöngu í pinnaða GitHub release-skrá):

```bash
bash scripts/setup-rtk.sh
```

Sjálfgefið er sett í `$HOME/.local/share/kringlan-rtk/bin/rtk`. Bæta þeirri möppu við PATH **í runtime agentins**, eða nota fulla slóð í skipunum. Setja umhverfisbreyturnar `RTK_TELEMETRY_DISABLED=1`, `RTK_RECALL=0` og `RTK_SUPPRESS_HOOK_WARNING=1` í umhverfið, ekki bara í setup-shell.

| Agent | Uppsetning |
|---|---|
| Codex Cloud | Nota setup script í skýjaumhverfisstillingum fyrir repo ef slíkur setup-fasi er í boði; annars keyra í netsambandshæfum skýjaterminal. Engin þörf fyrir opið net á agent-fasa eftir uppsetningu. |
| Claude Code Cloud | Nota setup script í skýjaumhverfi sem leyfir niðurhal eða keyra það í skýjaterminal. Nota sömu slóð og breytur. Ekki gera ráð fyrir að allar cloud sessions lesi project hooks. |
| OpenHands Cloud | Valfrjálst; aðeins í raunverulegu OpenHands agent-runtime, ekki öðru umhverfi með sama GitHub repo. Engin breyting á OpenHands trigger, áskrift eða lyklum. |
| ChatGPT/GitHub connector | Engin terminal-hook í beinum API köllum; RTK getur ekki þjappað niðurstöðum þeirra. |

Staðfesta bæði í agent-fasa og ekki aðeins í setup-fasa:

```bash
export PATH="$HOME/.local/share/kringlan-rtk/bin:$PATH"
export RTK_TELEMETRY_DISABLED=1 RTK_RECALL=0 RTK_SUPPRESS_HOOK_WARNING=1
rtk --version
rtk git status
rtk git log -n 15
rtk git diff
rtk gain
```

Agent-instruction: Fyrir studdar les-skipanir skaltu forgangsraða `rtk git status`, `rtk git log`, `rtk git diff` o.s.frv. Ef RTK er ekki til staðar eða þjappað úttak vantar upplýsingar, notaðu upprunalega skipun. Breyttu ekki prófunargáttum eða villustöðu. Ekki keyra aftur Actions próf í agentnum.

Í þessum pilot eru beinar skipanir notaðar; engir hooks eða agent-stillingar eru breyttar sjálfkrafa. Upstream styður Claude Code og Codex CLI hooks, en þarf að prófa sérstaklega í hverju hýstu runtime áður en virkjað er.

## Mæling og rekstur

- Finna **RTK cloud pilot** á [Actions](https://github.com/kringlan-eyjolfur/prufa/actions). Eftir innleiðingu: Run workflow → main.
- Job Summary sýnir raw bytes, RTK bytes og hlutfallslega breytingu. `rtk gain` gefur viðbótar token-mat. Þetta er ekki raunveruleg gjaldfærð notkun eða heildarsparnaður í líkaninu.
- Pilot keyrir án AI-kalls; sparnaður í AI-samtali verður fyrst þegar agentinn sér þjappað úttak. Nota rökrétta afmörkun, ekki lesa allt repo eða full logs nema þörf sé á.
- Staðfesta villur með hráu úttaki og exit code. Engin sjálfvirk þjöppun á release gate.
- Við uppfærslu: sækja nýjan OSS release digest af opinberu GitHub release, uppfæra `version` og `digest` í sama PR og keyra pilot aftur. Ekki slökkva á checksum-staðfestingu.
- Rollback: hætta að nota RTK prefix, fjarlægja setup script úr agent-umhverfi og eigin RTK-möppu (ekki aðrar stillingar). Workflow er óháð release; fjarlægja með sérstöku PR ef þörf er á.

Heimildir: [opinber útgáfa](https://github.com/rtk-ai/rtk/releases/tag/v1.4.0), [uppsetning](https://github.com/rtk-ai/rtk/blob/v1.4.0/INSTALL.md), [stillingar](https://github.com/rtk-ai/rtk/blob/v1.4.0/docs/guide/getting-started/configuration.md), [Codex Cloud setup](https://learn.chatgpt.com/docs/environments/cloud-environment), [Claude cloud stillingar](https://code.claude.com/docs/en/settings).
