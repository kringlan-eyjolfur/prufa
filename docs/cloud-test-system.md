# OpenHands Cloud prufukerfi — prufa.kringlan.is

## Eigandi og afmörkun

Eigandi: Eyjólfur Árnason. Hýsing: GitHub Pages. Repository:
`kringlan-eyjolfur/prufa`. Þetta er skydda prufusíða fyrir OpenHands, ekki Forms,
Ticket eða production kerfi.

Verkferli: GitHub Issue → OpenHands Cloud → eigin grein → PR → GitHub Actions CI →
`Automatic release` → `main` → GitHub Pages → `Verify Pages release`.

## Innviðir og gagnastraumur

- Pages source: `main`, repository root; custom domain `prufa.kringlan.is`.
- `CNAME` má ekki breytast.
- Síðan notar aðeins `Date`/`Intl`; engin notendagögn eru send eða vistuð.
- CI setur statíska HTML í Edge og hindrar öll netverk.
- Pages þjónar sömu skrár.

## Heimildir og kostnaður

OpenHands GitHub App þarf takmarkaða Issue, PR, Contents, Actions og Workflow
scope fyrir þetta eina repo. Engin organization-wide admin, secrets, DNS eða Pages
settings heimild. Token/keys eru aldrei í kóða. Greiddur LLM key og ný þjónusta eru
bönnuð án sérstakrar samþykktar.

GitHub Pages, standard Actions og OpenHands Cloud single-user þjónusta eru ætlaðar
sem ókeypis fyrir þetta tiltekna public repo. Ef kvóti/key er ekki sannreyndur
ókeypis stoppar útgáfan sem `BLOCKED`.

## Útgáfuhlið

1. Issue er opin og `oh-ready`.
2. PR notar `openhands/*` eða `copilot/*`, er ekki draft og vísar `Issue #N`.
3. Head SHA samsvarar grænu `Prufa CI` run.
4. PR er mergeable, ekki `blocked`, CNAME óbreytt og diff innan allow-list.
5. `Automatic release` squash-sameinar og Issue helst opin.
6. GitHub Pages build verður grænt.
7. `Verify Pages release` sannreynir HTTPS, version, build SHA og 2027-texta.

## Rollback

Rollback er ný PR sem endurheimtir síðustu sannreyndu útgáfu og fer í gegnum sama
CI/release ferli. Engin force push, Issue-lokun eða DNS/CNAME-breyting.

## Sönnunargögn

- Issue og PR hlekkur;
- head commit;
- `Prufa CI` URL;
- `Automatic release` URL;
- Pages build URL;
- `Verify Pages release` URL;
- útgáfunúmer, build commit og 2027-texti af opinberu léni.
