# OpenHands Cloud — sjálfvirk og gjaldfrjáls uppsetning

## Hvaða hlutum er sjálfvirkt

OpenHands Cloud tekur `oh-ready` Issue, vinnur á sérstakri grein og opnar PR með
`Issue #N`. `Prufa CI` keyrir, `Automatic release` squash-sameinar þegar hard gates
standast og GitHub Pages gefur út. `Verify Pages release` staðfestir lén, útgáfu,
build commit og 2027-texta.

## Ókeypis mörk

- Opnari repo + GitHub Pages + standard GitHub-hosted Actions: ókeypis.
- OpenHands Cloud single-user cloud þjónustan sjálf er skráð free.
- Enginn greiddur LLM key, addon eða önnur þjónusta má tengjast án sérstakrar
  samþykktar. Ef free kvóti/key er ekki til staðar verður atburður `BLOCKED`.

## Stilla einu sinni af eiganda

1. Skráðu þig inn í OpenHands Cloud með GitHub.
2. Settings → Integrations → GitHub.
3. Veldu aðeins `kringlan-eyjolfur/prufa`.
4. Staðfestu Issue, PR, Contents, Actions og Workflow scope; ekki secrets eða
   organization-wide admin.
5. Stofnaðu automation trigger fyrir Issue label `oh-ready`.
6. OpenHands opnar PR á `openhands/*` grein með `Issue #N`; enginn push á main.
7. Settu kostnaðarlás/kvóta í 0 gjöld: enginn paid key eða cloud addon.
8. Samþykktu fyrsta nýja workflow-run með **Approve and run workflows** í GitHub.

OpenHands Cloud er ekki fullsannað fyrr en `oh-ready` Issue skapar PR sjálfkrafa
og PR/CI/deploy eru rekjanleg í GitHub.

## Útgáfu- og Issue-regla

- `Issue #N` vísar í Issue án þess að loka því.
- `Automatic release` krefst opins `oh-ready` Issue og græns CI.
- Auto-merge gildir aðeins um þessa prufusíðu.
- Issue helst opið sem release-historía.
- `blocked` label, CNAME-breyting, óleyfileg skrá eða misræmi SHA stöðvar útgáfu.

## Eftir bootstrap

Eftir fyrsta samþykkta CI run og bootstrap-PR er ekkert handvirkt merge. Hvert
næsta OpenHands/Copilot PR fer sjálfkrafa í gegnum CI, merge, Pages build og
public read-back. DNS/CNAME er óbreytt.

## Mótframkvæmd

- Enginn token í kóða eða repository secrets.
- Enginn greiddur API key án sérstakrar samþykktar.
- Engin bypass á fyrsta workflow-gate.
- Engin handvirk merge-aðgerð fyrir staðlaða prufuútgáfu eftir bootstrap.
- Engin auto-release á öðrum repos.
