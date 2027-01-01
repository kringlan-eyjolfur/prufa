# AI vinnureglur — forðast tvíverknað og óþarfa kostnað

## Markmið
Hvert Issue skal hafa einn rekstrarveg, einn orkestrator, einn PR og sannanlega
lokanir í GitHub Actions/Pages. Reglan gildir öllum AI framkvæmdaraðilum í þessu
prufurepo: Local Windows OpenHands, OpenHands Cloud og GitHub Copilot.

## Preflight gate

Áður en AI breytir skrá skal hún skrá í Issue/PR:

- repo og sjálfgefin hýsing;
- branch og base;
- útgáfulén, CNAME og DNS-staða;
- execution label og staðfesta keyrsluleið;
- opin Issue fyrir verkið;
- fyrirliggjandi PR/branch fyrir sama verk;
- hvort útgáfu- eða merge-samþykki þarf;
- staða kostnaðar og greiddra lykla;
- ætlun á hvaða eina PR verður skilað.

Ef eitthvað er óljóst: `BLOCKED`, ekki giska.

## Routing

- `execution:local-windows`: sjálfgefið.
- `execution:openhands-cloud`: aðeins bein eigandaval.
- `ready` þýðir tilbúið til routing, ekki sjálft umhverfi.
- Bæði eða hvortugt execution-label vantar: `BLOCKED`.

## Engin tvívinna

- Eitt Issue → einn PR → einn orkestrator.
- Ef fyrri grein/PR er til, halda áfram þar.
- Annað líkan yfirtekur aðeins eftir skráða eigandaáætlun og Blocked handoff.
- Annað líkan endurskrifar ekki sama diff.
- Aldrei útbúa nýja tilraun bara til að fara framhjá workflow approval, review eða
  útgáfuleið.

## Tvær lagfæringar að hámarki

Sama villa má fá tvær afmörkuð lagfæringar. Tilraun nr. 3 er bönnuð. Eftir tvær:

1. hætta að prófa sama ferli;
2. skrá rót vandans, sýnir, run/commit og hvað var útilokað;
3. merkja PR/Issue `BLOCKED`;
4. skipta um líkan/eiganda aðeins ef handoff er skráður;
5. ekki fela blocker með nýrri grein eða PR.

## Prófanir og kostnaður

- GitHub Actions keyrir lint/typecheck/test/build/E2E/Pages.
- AI les run logs og skilar niðurstöðu; hún keyrir ekki sama CI staðbundið.
- Enginn greiddur model fallback eða API-key utan samþykktar únustu.
- Ef credit/quota/key vantar: stoppa `BLOCKED`.
- Local Windows er sjálfgefið. Dýrara líkan aðeins fyrir óútrætt root-cause eftir
  tvær afmörkuð tilraun.

## Loka PR og gamle teinar

Ónotaðir eða úreltir PR eru ekki hunsaðir sjálfkrafa. Stofna skal cleanup Issue,
bera breytingar við main og skrá eitt af:

- uppfæra og halda áfram;
- taka saman við existing PR;
- skipta út með nýjan PR eftir eigandaáætlun;
- loka með skráða ástæðu og samþykki.

Núverandi cleanup: #5 og #7 í `kringlan-eyjolfur/prufa` eru opin og verða að
endurskoða áður en ný PR á sama sjálfvirku útgáfusvæði hefst.
