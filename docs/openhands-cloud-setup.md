# OpenHands Cloud — handvirkt Cloud-val, local Windows sem sjálfgefið

## Routing-regla

GitHub Issue routing er frumorsök verkið:

| Labels | Umhverfi | Trigger |
|---|---|---|
| `ready` + `execution:local-windows` | Local Windows OpenHands | staðbundin vél pollar/bíður Issue |
| `ready` + `execution:openhands-cloud` | OpenHands Cloud | OpenHands Cloud trigger |
| Ekkert eða bæði execution-label | Óvíst / `BLOCKED` | enginn trigger |

Sjálfgefið Issue-form býr til `execution:local-windows`. Til að senda til Cloud
þarf eigandi að velja sérform `OpenHands Cloud verk` eða bæta beinlínis við
`execution:openhands-cloud` og fjarlægja local-labelið. Enginn agent má gera það
sjálfkrafa.

## Cloud trigger

OpenHands Cloud automation hlustar aðeins á:

- Issue with label `ready`;
- og label `execution:openhands-cloud`;
- ekki label `execution:local-windows`;
- ekki `blocked`.

Local Windows automation hlustar aðeins á:

- Issue with label `ready`;
- og label `execution:local-windows`;
- ekki label `execution:openhands-cloud`;
- ekki `blocked`.

Þetta tryggir að Issue fari aðeins á einn stað og að Cloud sé aldri sjálfgefið.

## Eitt skipti af eiganda

Í OpenHands Cloud:

1. Tengja GitHub repo `kringlan-eyjolfur/prufa`.
2. Staðfesta takmarkaða Issue/PR/Contents/Actions/Workflow scope.
3. Stofna trigger fyrir `execution:openhands-cloud` **og** `ready`.
4. Enginn trigger fyrir `ready` eitt og sér.
5. Setja kostnaðar- eða kvótalás í 0 greidd gjöld; enginn paid LLM key án samþykkis.
6. Prófa eitt Cloud Issue og staðfesta að local Windows hafi ekki tekið það.

Í local Windows vél:

1. Poll/trigger hlustar á `execution:local-windows` **og** `ready`.
2. Hún má ekki taka Issue sem hefur `execution:openhands-cloud`.
3. Hún skráir móttöku, branch og PR hlekk á Issue.
4. Hun skal hætta ef báðar eða engin execution-label eru til.

## Næsta verkferli og útgáfa

Bæði Cloud og local opna PR á sérgrein með `Issue #N`. `Prufa CI`,
`Automatic release` og `Verify Pages release` eru sameiginlegir óháð
framkvæmdarstað. Ekki breyta CNAME/DNS, bæta kostnaði eða loka Issue.
