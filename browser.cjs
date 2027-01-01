const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const sourceCommit = process.env.GITHUB_SHA || '0000000000000000000000000000000000000000';
  const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8')
    .replaceAll('{{ site.github.build_revision | slice: 0,7 }}', sourceCommit.slice(0, 7))
    .replaceAll('{{ site.github.build_revision }}', sourceCommit);
  const browser = await chromium.launch({ channel: 'msedge', headless: true, chromiumSandbox: true });
  try {
    for (const width of [320, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, timezoneId: 'Asia/Tokyo' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => { errors.push('network request detected'); return route.abort(); });
      await page.clock.install({ time: new Date('2026-05-09T23:59:57Z') });
      await page.setContent(html);

      const text = id => page.locator(`#${id}`).innerText();
      assert.equal(await page.locator('h1').innerText(), 'Kringlan – prufusíða');
      assert.equal(await page.getByTestId('version').innerText(), 'v0.27');
      assert.equal(await page.getByTestId('source-commit').innerText(), `commit ${sourceCommit.slice(0, 7)}`);
      assert.equal(await page.getByText('Nú er komið árið 2027').isVisible(), true);
      assert.equal(await page.getByRole('heading', { name: 'Útgáfupróf 0.27' }).isVisible(), true);
      assert.equal(await page.getByRole('button', { name: 'Keyra útgáfupróf 0.27' }).isVisible(), true);
      assert.match(await text('clock'), /^23:59:/);
      assert.match(await text('date'), /9\. maí 2026/i);

      await page.clock.fastForward(4000);
      assert.match(await text('clock'), /^00:00:/);
      assert.match(await text('date'), /10\. maí 2026/i);

      const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundImage);
      const themeButton = theme => page.locator(`[data-theme-choice="${theme}"]`);
      const assertTheme = async theme => {
        assert.equal(await page.locator('body').getAttribute('data-theme'), theme);
        assert.equal(await themeButton(theme).getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator('[aria-pressed="true"][data-theme-choice]').count(), 1);
        assert.notEqual(await themeButton(theme).evaluate(element => getComputedStyle(element).backgroundColor),
          await page.locator('[aria-pressed="false"][data-theme-choice]').first().evaluate(element => getComputedStyle(element).backgroundColor));
      };
      assert.equal(await page.getByRole('group', { name: 'Veldu litaþema' }).getByRole('button').count(), 3);
      await assertTheme('ocean');
      const backgrounds = new Set();
      for (const theme of ['night', 'sand', 'ocean']) {
        await themeButton(theme).click();
        await assertTheme(theme);
        backgrounds.add(await background());
        await page.click('#test');
        assert.match(await text('result'), /^PASS · \d{2}:\d{2}:\d{2}$/);
      }
      assert.equal(backgrounds.size, 3);
      await themeButton('sand').focus();
      await page.keyboard.press('Space');
      await assertTheme('sand');
      assert.equal(await themeButton('sand').evaluate(element => element.matches(':focus-visible') && parseFloat(getComputedStyle(element).outlineWidth) >= 3), true);
      await themeButton('night').focus();
      await page.keyboard.press('Enter');
      await assertTheme('night');

      await page.click('#test');
      assert.match(await text('result'), /^PASS · \d{2}:\d{2}:\d{2}$/);
      await page.evaluate(() => {
        document.querySelector('#clock').textContent = 'bad';
        document.querySelector('#test').click();
      });
      assert.match(await text('result'), /^FAIL · \d{2}:\d{2}:\d{2}$/);
      await page.clock.fastForward(2000);
      await page.click('#test');
      assert.match(await text('result'), /^PASS · \d{2}:\d{2}:\d{2}$/);
      await page.evaluate(() => {
        document.querySelector('[data-theme-choice="sand"]').setAttribute('aria-pressed', 'true');
        document.querySelector('#test').click();
      });
      assert.match(await text('result'), /^FAIL · \d{2}:\d{2}:\d{2}$/);
      await themeButton('night').click();
      await page.evaluate(() => {
        document.body.dataset.theme = 'invalid';
        document.querySelector('#test').click();
      });
      assert.match(await text('result'), /^FAIL · \d{2}:\d{2}:\d{2}$/);
      await themeButton('sand').click();
      await page.clock.fastForward(2000);
      await page.focus('#test');
      await page.keyboard.press('Enter');
      assert.match(await text('result'), /^PASS · \d{2}:\d{2}:\d{2}$/);
      assert.equal(await page.locator('#test').evaluate(element => element.matches(':focus-visible')), true);

      const fortuneButton = page.getByRole('button', { name: 'Prófaðu heppnina 🍀' });
      assert.equal(await fortuneButton.isVisible(), true);
      assert.equal(await page.locator('#fortune-result').getAttribute('aria-live'), 'polite');
      const fortunes = [];
      for (let index = 0; index < 10; index += 1) {
        await page.evaluate(value => { Math.random = () => value; }, (index + 0.5) / 10);
        await fortuneButton.click();
        fortunes.push(await text('fortune-result'));
      }
      assert.equal(new Set(fortunes).size, 10);
      assert.ok(fortunes.every(message => message.length >= 20));

      await fortuneButton.focus();
      await page.evaluate(() => { Math.random = () => 0; });
      await page.keyboard.press('Enter');
      assert.equal(await text('fortune-result'), fortunes[0]);
      await page.evaluate(() => { Math.random = () => 0.11; });
      await page.keyboard.press('Space');
      assert.equal(await text('fortune-result'), fortunes[1]);
      assert.equal(await fortuneButton.evaluate(element => element.matches(':focus-visible')), true);

      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).transitionDuration), '0s');
      assert.equal(await page.locator('#fortune-result').evaluate(element => getComputedStyle(element).animationName), 'none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      assert.deepEqual(errors, []);

      console.log(`${width} PASS`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
