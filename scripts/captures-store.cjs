// Captures pour l'App Store, en français et en anglais, aux tailles demandées par Apple :
// iPhone 6,9 pouces (1320 × 2868) et iPad 13 pouces (2064 × 2752), en portrait.
// Usage : node scripts/captures-store.cjs  → store/captures-app-store/<appareil>-<langue>/N-nom.png
// Les tailles viennent de la page « Screenshot specifications » d'Apple : à revérifier si App Store Connect les refuse.
const fs = require('fs');
const path = require('path');
const { chromium, URL, open, fixture } = require('../tests/helpers.cjs');

const OUT = path.join(__dirname, '..', 'store', 'captures-app-store');
const DEVICES = {
  'iphone-6.9': { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  'ipad-13': { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
};
// Mondes montrés en pleine course, avec leur spectacle : Japon, Amsterdam, Île des Pirates, Copenhague, New York.
const WORLDS = [[1, 'japon'], [10, 'amsterdam'], [12, 'pirates'], [11, 'copenhague'], [2, 'new-york']];

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function shot(page, dir, name) {
  await page.screenshot({ path: path.join(dir, name + '.png') });
}

// Fait courir le personnage quelques secondes en sautant de temps en temps.
async function run(page, ms) {
  for (let t = 0; t < ms; t += 500) {
    await page.keyboard.down('Space'); await sleep(160); await page.keyboard.up('Space'); await sleep(340);
  }
}

(async () => {
  const browser = await chromium.launch();
  for (const [dev, opts] of Object.entries(DEVICES)) for (const locale of ['fr-FR', 'en-US']) {
    const dir = path.join(OUT, dev + '-' + locale.slice(0, 2));
    fs.mkdirSync(dir, { recursive: true });
    let n = 1;
    const ctxOpts = { ...opts, locale };

    // 1. Écran titre : la glace, la cigogne, le faune et la case pour créer son doudou.
    {
      const { ctx, page, errs } = await open(browser, ctxOpts, "localStorage.setItem('glace-licorne:tampons', '[1,10,12,11,2,4]');");
      await page.goto(URL); await sleep(1500);
      await shot(page, dir, (n++) + '-titre');
      // 2. Le carnet de voyage, ouvert sur le tampon des pirates.
      await page.evaluate(() => { localStorage.setItem('glace-licorne:tampons', '[1,10,11,2,4,12]'); });
      await page.reload(); await sleep(1200);
      await page.evaluate(() => __t.openCarnet()); await sleep(600);
      await shot(page, dir, (n++) + '-carnet');
      if (errs.length) throw new Error(errs.join('\n'));
      await ctx.close();
    }

    // 3. L'atelier photo, avec la photo d'un ourson (image d'exemple des tests).
    {
      const { ctx, page, errs } = await open(browser, ctxOpts);
      await page.goto(URL); await sleep(800);
      await page.evaluate(() => __t.newDoudou());
      const fc = page.waitForEvent('filechooser');
      await page.locator('label.cr-btn.alt').click();
      await (await fc).setFiles(fixture('ours.jpg'));
      await sleep(1200);
      await shot(page, dir, (n++) + '-atelier-photo');
      if (errs.length) throw new Error(errs.join('\n'));
      await ctx.close();
    }

    // 4 à 8. Les mondes, en pleine course, pendant leur spectacle.
    for (const [w, name] of WORLDS) {
      const { ctx, page, errs } = await open(browser, ctxOpts);
      await page.goto(URL); await sleep(800);
      // Le départ lance un voyage vers un monde tiré au hasard : on attend qu'il soit fini avant de choisir le monde,
      // puis que le nom du monde et l'avion soient passés, pour que le décor reste dégagé.
      await page.keyboard.press('Space'); await run(page, 3000);
      await page.evaluate(w => { __g.route = [w, w, w, w]; __g.setWorld(w); }, w);
      await run(page, 9500);
      await page.evaluate(w => __g.startEvent(w), w);
      await run(page, 2000);
      await shot(page, dir, (n++) + '-' + name);
      if (errs.length) throw new Error(errs.join('\n'));
      await ctx.close();
    }
    console.log(dir, n - 1, 'captures');
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
