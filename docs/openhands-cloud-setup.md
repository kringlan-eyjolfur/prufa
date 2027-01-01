# OpenHands Cloud — sjálfvirk og gjaldfrjáls uppsetning

## Hvaða hlutum er hægt að gera sjálfvirkt

Eftir eina handvirka eigandastillingu ræður OpenHands Cloud við GitHub Issue og
opnar PR á sérstakri grein. GitHub Actions keyrir CI á PR og GitHub Pages
gefur út sjálfkrafa eftir samþykkt merge í `main`.

## Hvaða hlutar eru ókeypis

- Opinbert `kringlan-eyjolfur/prufa` repository: enginn hosting-kostnaður.
- GitHub Pages: innifalið fyrir opinbera repo.
- GitHub Actions með GitHub-hosted runner: ókeypis fyrir opinbera repo.
- OpenHands Cloud einnota cloud-plan: Cloud þjónustan sjálf er skráð sem free.
- Líkana-/lykill-notkun: ekki bundin til kerfinu hér; enginn greiddur LLM key má
  tengjast nema Eyjólfur samþykkir hann sérstaklega.

Ef ókeypis Cloud-kvóti eða líkanalími er ekki til staðar má keyrslan ekki skipta
sjálfvirkt yfir í greitt API. Þá er Issue merkt `BLOCKED`.

## Stilla einu sinni af eiganda

Þessi uppsetning er viljandi ekki geymd sem token í repositoryinu:

1. Skráðu þig inn í OpenHands Cloud með GitHub aðgangnum.
2. Opnaðu Settings → Integrations → GitHub.
3. Veldu `kringlan-eyjolfur/prufa` sem repository scope.
4. Staðfestu að OpenHands hafi Issue, PR, Contents, Actions og Workflow aðgang,
   en ekki organization-wide admin eða secrets access.
5. Ef OpenHands Cloud tekur við Issue skal nota `ready` ásamt nákvæmlega einu
   `execution:`-merki; `oh-ready` er ekki release-trigger.
6. Veldu að OpenHands skuli vinna á nýrri grein og opna einn PR, ekki push-a á
   `main` eða merge-a.
7. Settu kostnaðarlás/kvóta í 0 gjöld: enginn paid API key, enginn cloud addon.
8. GitHub Copilot cloud agent má forrita þegar eigandi velur það sérstaklega í
   Issue; sjálfvirkni má ekki skipta yfir í annað keyrsluumhverfi.
9. Prófaðu með einu Issue úr `.github/ISSUE_TEMPLATE/openhands-cloud.yml`.

Við inntakspróf þarf OpenHands að skrifa "móttekið" saman með Issue/PR tengli.
Ef það gerist ekki er sjálfvirkni ekki sönnuð.

## GitHub Actions samþykki

Nýr workflow getur beðið eiganda um fyrsta samþykki áður en fyrsta job keyrir.
Þetta verndarskref er ekki hægt að leyfa frá pull-request kóða eða repository
secret. Eigandi þarf einu sinni að velja **Approve and run workflows** á
Actions-runni.

Eftir þá samþykkt:

- hvert Issue/PR verður CI-sannað sjálfkrafa;
- Pages deployar sjálfkrafa eftir samþykkt merge í `main`;
- ekkert þarf að keyra staðbundið;
- OpenHands Cloud sér sjálfkrafa um afmarkaða Issue-inntakið;
- sjálfvirka release gate-ið sameinar aðeins PR sem standast öll skilyrði og
  sannreynir svo Pages; eigandi sameinar breytingar á workflowum og `AGENTS.md`.

## GitHub Pages útgáfa

Pages er þegar stillt á `main` og root í GitHub repo. CNAME er óbreytt.
Eftir merge á PR býr GitHub til nýja Pages deployment run. Samþykkt útgáfa telst
bara svo þegar run er `success` og `https://prufa.kringlan.is` sýnir rétt
útgáfunúmer og `Nú er komið árið 2027`.

## Mótframkvæmd

- Ekki reyna að keyra OpenHands með leyfðum GitHub token í kóða.
- Ekki stofna API key í repository/Actions secret án sérstaks samþykkis.
- Ekki nota `gh workflow run` til að sniða sig framhjá fyrsta samþykki.
- Release workflow sameinar aðeins eftir gate; það opnar Issue aftur ef merge
  lokar því. Það breytir aldrei DNS.
- Ekki fullyrða free-tier ef OpenHands kvóti/key er ekki sannreyndur í Cloud UI.
