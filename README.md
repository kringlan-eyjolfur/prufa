# Kringlan – prufusíða

Opinber GitHub Pages prufusíða fyrir `prufa.kringlan.is`.

## Hýsing

- Repository: `kringlan-eyjolfur/prufa`
- GitHub Pages branch: `main`
- Custom domain: `prufa.kringlan.is` (`CNAME` í rót)
- Útgáfa: `v0.2.0`
- Staða: undir yfirferð í Pull Request; ekki birt fyrr en PR er samþykkt og sameinaður

Síðan er sjálfstæð HTML/CSS/JavaScript síða án smíðaskrefs, ytra API-kalls,
myndasafns, leturhýsingar eða framleiðslulausnar.

## Virkni

- Lifandi klukka og íslensk dagsetning í `Atlantic/Reykjavik`.
- Aðgengileg stjórntæki, lyklaborðsfókus og ljós/dökk þema.
- Raunverulegt próf á sýndum tíma og dagsetningu.
- Responsive stjórnborð fyrir 320 px og skjáborð.
- Sýnir „Nú er komið árið 2027“ og núverandi útgáfu.

## Prófanir í skýinu

GitHub Actions keyrir `.github/workflows/prufa-ci.yml` með Microsoft Edge fyrir
320 og 1440 px. Prófið notar Node.js og Playwright, hindrar ytri netbeiðnir og
staðfestir klukku yfir miðnætti, þemu með mús og lyklaborði, bilanaskráningu,
fókus, overflow og útgáfunúmer.

Skýprófið er keyrt af PR; það notar ekki staðbundið Ollama, greidd AI-API eða
Azure/Cloudflare.

## Útgáfa

1. Yfirfara breytingar og GitHub Actions niðurstöðu.
2. Samþykkja PR handvirkt.
3. Sameina í `main` aðeins eftir útgáfusamþykki.
4. Staðfesta Pages build, HTTPS og sýnilegt `v0.2.0` á `prufa.kringlan.is`.
5. Við bilun endurheimta síðustu grænu commit á `main` og laga CNAME ekki.
