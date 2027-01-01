# Sjálfvirk prufuútgáfa og execution routing

## Routing er alltaf ákveðið í GitHub Issue

- `execution:local-windows` er sjálfgefið úr local Issue-form.
- `execution:openhands-cloud` verður aðeins valið sérstaklega í Cloud Issue-form
  eða af eiganda áður en `ready` er bætt við.
- Bæði eða hvortugt vantar = `BLOCKED`; enginn agent giskar.
- `ready` segir að verkið sé tilbúið, ekki hvar það keyrir.

## Trigger

1. Opin Issue hefur `ready` og nákvæmlega eitt execution-label.
2. Rétt keyrandi umhverfi tekur verkið: local Windows eða OpenHands Cloud.
3. Vinnandi opnar grein `openhands/*` eða `copilot/*` og PR með `Issue #N`.
4. `Prufa CI` keyrir Edge við 320/1440 px og verður `success`.
5. `Automatic release` sannreynir routing, SHA, Issue, CNAME og diff og squash-sameinar.
6. GitHub Pages deployar `main`.
7. `Verify Pages release` sannreynir lén, version, commit og 2027-texta.

## Cloud vs. local

OpenHands Cloud trigger má aðeins hlusta á `ready` +
`execution:openhands-cloud` og stoppar ef local label er einnig til.

Local Windows trigger má aðeins hlusta á `ready` + `execution:local-windows` og
stoppar ef Cloud label er til. Allt nýtt hefðbundið Issue-form fer local.

## Hörð gát

Sjálfvirk sameining stoppar ef route er óljós, Issue er lokað, `ready` vantar,
branch/PR er röng, SHA misræmist, CNAME breyttist, diff er utan allow-list,
`blocked` label er til eða CI er ekki grænt.

## Hvað er sjálfvirkt eftir bootstrap

Eftir fyrsta samþykkt workflow gate þarf enginn handvirkur merge. Cloud-val er
samt áfram handvirk Issue-routing ákvörðun eiganda; það verður ekki sjálfgefið.
