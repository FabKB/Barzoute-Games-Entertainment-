// Version gratuite (sans achat intégré) : Atelier illimité pour tout le monde, pas d'écran d'achat,
// pas de boutique Apple/Google dans l'app, et les doudous cigogne et faune sont jouables.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, devices, URL, open, tap, visible } = require('./helpers.cjs');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

const twoDoudous = 'localStorage.setItem("glace-licorne:doudous", ' + JSON.stringify(JSON.stringify([
  { id: 'd1', name: 'A', rows: ['.KK.', 'KaaK', '.KK.'], pal: { a: '#c08040' } },
  { id: 'd2', name: 'B', rows: ['.KK.', 'KaaK', '.KK.'], pal: { a: '#40a0c0' } }
])) + ');';

for (const [locale, names, info] of [['fr-FR', ['GLACE', 'CIGOGNE', 'FAUNE'], 'Crée autant de doudous que tu veux !'], ['en-US', ['GLACE', 'STORK', 'FAUN'], 'Make as many toys as you like!']]) {
  test(`gratuit : glace, cigogne et faune, et un 3e doudou sans achat (${locale})`, async () => {
    const { ctx, page, errs } = await open(browser, { ...devices['iPhone 13'], locale }, twoDoudous);
    await page.goto(URL); await page.waitForTimeout(600);
    assert.deepEqual(await page.evaluate(() => __t.roster().slice(0, 3).map(c => c.name)), names);
    await page.evaluate(() => __t.newDoudou());
    assert.ok(await visible(page, '#creator'), 'atelier ouvert directement');
    assert.ok(!(await visible(page, '#gate')) && !(await visible(page, '#paywall')), 'ni contrôle parental ni écran d\'achat');
    await tap(page, '#crCancel');
    await page.evaluate(() => __t.openGallery());
    assert.equal(await page.textContent('#gaInfo'), info);
    assert.ok(await page.isHidden('#gaRestore'), 'pas de « restaurer mes achats »');
    assert.deepEqual(errs, []);
    await ctx.close();
  });
}

test("gratuit dans l'app : la boutique d'Apple ou de Google n'est pas chargée", async () => {
  const { ctx, page, errs } = await open(browser, { ...devices['iPhone 13'] }, twoDoudous +
    'window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", registerPlugin: () => ({}), Plugins: {} };');
  const asked = [];
  page.on('request', r => { if (r.url().includes('/iap/')) asked.push(r.url()); });
  await page.goto(URL); await page.waitForTimeout(800);
  assert.deepEqual(asked, [], 'bibliothèque d\'achat pas demandée');
  await page.evaluate(() => __t.newDoudou());
  assert.ok(await visible(page, '#creator'));
  assert.deepEqual(errs, []);
  await ctx.close();
});
