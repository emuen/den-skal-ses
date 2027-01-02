/* The app in a real browser at phone size, against the stand-in storage and a stand-in relay. Two people, two phones. */
'use strict';
const { chromium } = require('playwright-core'),
  a = require('node:assert/strict'),
  fs = require('fs');
const fake = require('./fake-firestore.js'),
  SITE = 'http://localhost:' + (process.env.CHECK_PORT || 8766) + '/';
const HITS = [
  { media_type: 'person', id: 1, name: 'Druk Person' },
  {
    media_type: 'movie',
    id: 580175,
    title: 'Druk',
    original_title: 'Druk',
    release_date: '2020-09-24',
    overview: '',
    poster_path: '/x.jpg',
  },
  {
    media_type: 'tv',
    id: 7,
    name: '<img src=x onerror=window.hacked=1>',
    original_name: 'Bad',
    first_air_date: '2021-01-01',
    overview: 'En serie.',
  },
];

const ABOUT = {
  overview: 'Om Druk.',
  runtime: 117,
  genres: [{ name: 'Drama' }],
  imdb_id: 'tt10288566',
  credits: {
    cast: [{ name: 'Mads Mikkelsen', character: '<b>Martin</b>' }],
    crew: [{ name: 'Thomas Vinterberg', job: 'Director' }],
  },
  'watch/providers': { results: { DK: { flatrate: [{ provider_name: 'Viaplay' }] } } },
};
const LOVE = {
  media_type: 'movie',
  id: 9,
  title: 'Kærlighed for voksne',
  original_title: 'Kærlighed for voksne',
  release_date: '2022-08-26',
  overview: 'Dansk.',
};

let aboutIsDown = false;
(async () => {
  const db = await fake(),
    errors = [],
    asked = [],
    browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  fs.mkdirSync('tests/out', { recursive: true });
  async function phone() {
    const c = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      }),
      p = await c.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => errors.push(e.message));
    await c.route(
      (u) => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname),
      (r) => {
        const u = new URL(r.request().url());
        asked.push(u.href);
        if (u.hostname !== 'relay.test') return r.abort();
        if (r.request().method() === 'OPTIONS')
          return r.fulfill({
            status: 204,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Headers': 'X-Family',
            },
          });
        const json = (status, body) =>
          r.fulfill({ status, json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
        if (!/^[A-Za-z0-9]{22}$/.test(r.request().headers()['x-family'] || ''))
          return json(403, {});
        if (u.searchParams.get('q') === 'nede') return json(502, {});
        if (u.pathname === '/search')
          return json(200, {
            results: ['intet', 'kærl'].includes(u.searchParams.get('q'))
              ? []
              : u.searchParams.get('q') === 'kaerl'
                ? [LOVE]
                : HITS,
          });
        if (u.pathname === '/title')
          return aboutIsDown ? json(404, { error: 'question' }) : json(200, ABOUT);
        return json(200, { overview: 'English description.' });
      },
    );
    await c.route(/\/config\.js/, (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body:
          'window.DSS_CONFIG=' +
          JSON.stringify({ projectId: 'p', base: db.url, relay: 'https://relay.test' }),
      }),
    );
    return p;
  }
  const button = (p, name) => p.getByRole('button', { name, exact: true }),
    shot = (p, n) => p.screenshot({ path: 'tests/out/' + n + '.png' });
  const wide = (p) =>
    p.evaluate((w) => document.documentElement.scrollWidth - w, p.viewportSize().width); // not innerWidth: a phone zooms out to fit, and it grows along
  const eventually = async (f, want) => {
    let got;
    for (let i = 0; i < 40; i++) {
      got = await f();
      if (JSON.stringify(got) === JSON.stringify(want)) return;
      await new Promise((r) => setTimeout(r, 75));
    }
    a.deepEqual(got, want);
  };

  // Without the link there is nothing to do; the first one in types a name
  const mor = await phone();
  await mor.goto(SITE);
  await mor.getByText('Listen er kun for familien').waitFor();
  a.equal(await mor.getByRole('button').count(), 0);
  const code = require('../logic.js').newCode();
  await require('./contract.js').family('p', db.url, code);
  await mor.goto(SITE + '?1#familie=' + code);
  await mor.getByLabel('Hvad hedder du?').fill('Mor');
  await button(mor, 'Det er mig').click();
  await mor.getByText('Listen er tom').waitFor();
  const link = mor.url();
  a.match(link, /#familie=[A-Za-z0-9]{22}$/);

  // Find and add
  await button(mor, 'Anbefal noget').click();
  await mor.getByLabel('Søg efter').fill('intet');
  await mor.getByText('Ingen film eller serier hedder').waitFor();
  await mor.getByLabel('Søg efter').fill('kærl');
  await button(mor, 'Tilføj Kærlighed for voksne').waitFor();
  await mor.getByLabel('Søg efter').fill('nede');
  await mor.getByText('Søgningen virker ikke lige nu').waitFor();
  await mor.getByLabel('Søg efter').fill('druk');
  await button(mor, 'Tilføj Druk').waitFor();
  a.equal(await mor.locator('.hit').count(), 2);
  await shot(mor, 'search');
  await button(mor, 'Tilføj Druk').click();
  const druk = (p) => p.locator('#movie_580175');
  await druk(mor).getByText('English description.').waitFor();
  a.match(await druk(mor).innerText(), /Du anbefaler den[\s\S]*Druk[\s\S]*Film · 2020/);

  // More about it, in a sheet from the bottom that leaves the same way every time
  const sheet = mor.locator('dialog'),
    gone = () => sheet.waitFor({ state: 'detached' });
  const openIt = async () => {
    await druk(mor).locator('.poster').click({ force: true });
    await sheet.getByText('Hvor kan den ses?').waitFor();
    await mor.waitForTimeout(350);
  };
  await druk(mor).getByText('Streames på Viaplay', { exact: true }).waitFor();
  await gone();
  await openIt();
  await shot(mor, 'title');
  a.equal(
    await sheet.getByRole('link', { name: 'Se den på JustWatch' }).getAttribute('href'),
    'https://www.justwatch.com/dk/search?q=Druk',
  );
  for (const text of [
    'Film · 2020 · 1 t. 57 min. · Drama',
    'English description.',
    'Viaplay',
    'Thomas Vinterberg',
    'som <b>Martin</b>',
  ])
    await sheet.getByText(text).waitFor();
  const box = await sheet.boundingBox();
  a.ok(
    Math.abs(box.y + box.height - 844) < 2 && box.y > 90,
    'it stands on the bottom and leaves the list in sight',
  );
  await button(mor, 'Luk').click();
  await gone();
  await openIt();
  await mor.keyboard.press('Escape');
  await gone();
  await openIt();
  await mor.mouse.click(195, 30);
  await gone();
  /* Quickly down, and then still for a moment before letting go: it is how far that counts, not how fast it got there. */
  const pull = async (by) => {
    const top = box.y + 12;
    await mor.mouse.move(195, top);
    await mor.mouse.down();
    await mor.mouse.move(195, top + by / 2);
    await mor.mouse.move(195, top + by);
    await mor.waitForTimeout(300);
    await mor.mouse.up();
  };
  await openIt();
  await pull(60);
  await mor.waitForTimeout(400);
  a.equal((await sheet.boundingBox()).y, box.y, 'a short pull lets it fall back');
  await pull(420);
  await gone();
  // The relay can't answer: what the list knows is still there, and it says so
  aboutIsDown = true;
  await openIt();
  await sheet.getByText('Resten kan ikke hentes lige nu').waitFor();
  await sheet.getByText('English description.').waitFor();
  await button(mor, 'Luk').click();
  await gone();
  aboutIsDown = false;

  // The invitation is the family's link and nothing else: Messenger makes a card of it
  await mor.evaluate(() => {
    navigator.share = async (what) => {
      window.sent = what;
    };
  });
  await button(mor, 'Du er Mor. Åbn familien').click();
  await button(mor, 'Inviter med link').click();
  a.deepEqual(await mor.evaluate(() => window.sent), {
    title: 'Den skal ses',
    url: 'https://relay.test/del/' + code,
  });
  await button(mor, 'Luk').click();
  await gone();
  // Somebody else in the family, from the link
  const far = await phone();
  await far.goto(link);
  await button(far, 'Mor').waitFor();
  await far.getByLabel('Skriv dit navn').fill('Far');
  await button(far, 'Det er mig').click();
  await druk(far).getByText('Mor anbefaler den', { exact: true }).waitFor();
  a.equal(await druk(far).getByText('Fjern').count(), 0, 'only the one who added it can remove it');
  a.equal(
    await druk(mor).locator('.want, .give').count(),
    0,
    'whoever recommended it has nothing to take back',
  );
  // "Fortæl familien" is for whoever recommended it, and sends one link to that title
  a.equal(await druk(far).getByText('Fortæl familien').count(), 0);
  await mor.evaluate(() => {
    navigator.share = async (what) => {
      window.sent = what;
    };
  });
  await button(mor, 'Fortæl familien om Druk').click();
  a.deepEqual(await mor.evaluate(() => window.sent), {
    title: 'Druk',
    url: 'https://relay.test/del/' + code + '/movie_580175',
  });
  // Wants to see it: Mor is told, once. Then he has seen it, and the answer takes the place of the wish
  await far.locator('#want-movie_580175').click();
  await druk(far).getByText('Du vil se den!').waitFor();
  await far.locator('.strip.fresh').waitFor({ state: 'attached' });
  await druk(far).getByText('Mor anbefaler den', { exact: true }).waitFor();
  await eventually(() => far.locator('#want-movie_580175').getAttribute('aria-pressed'), 'true');
  await new Promise((r) => setTimeout(r, 300));
  await mor.reload();
  await mor.getByText('Far vil se Druk, som du anbefalede.').waitFor();
  await druk(mor).getByText('Far vil se den!').waitFor();
  a.equal(
    await mor.locator('.strip.fresh').count(),
    0,
    'a strip that was there already lies still',
  );
  await shot(mor, 'news');
  await button(mor, 'OK').click();
  await mor.reload();
  await druk(mor).getByText('Far vil se den!').waitFor();
  a.equal(await mor.getByText('som du anbefalede').count(), 0, 'told only once');
  await far.locator('#hat2-movie_580175').click();
  await druk(far).getByText('Delte meninger').waitFor();
  await druk(far).getByText('Mor anbefaler den.').waitFor();
  await druk(far).getByLabel('2 af 5 hatte').waitFor();
  a.equal(
    await far.locator('#want-movie_580175').count(),
    0,
    'whoever has seen it is not asked to want it',
  );
  a.equal(await druk(far).getByText('vil se den!').count(), 0);
  // Hiding is only for yourself
  await button(far, 'Skjul Druk for mig').click();
  await far.getByText('Du har skjult det hele').waitFor();
  await far.reload();
  await far.getByText('Du har skjult det hele').waitFor();
  await mor.reload();
  await druk(mor).waitFor();
  await button(far, 'Du er Far. Åbn familien').click();
  await button(far, 'Vis alt, du har skjult (1)').click();
  await druk(far).waitFor();
  await button(far, 'Anbefal noget').click();
  await far.getByLabel('Søg efter').fill('druk');
  await far.getByText('På listen').waitFor();
  await far.locator('.hit').nth(1).getByRole('button').click();
  await far.locator('#tv_7').waitFor();
  a.equal(await far.evaluate(() => window.hacked), undefined);

  // Mor's phone catches up, and her choice survives a reload
  await mor.reload();
  await druk(mor).getByLabel('2 af 5 hatte').waitFor();
  a.equal(await mor.locator('.card').count(), 2);
  await button(mor, 'Serier').click();
  a.equal(await mor.locator('.card').count(), 1);
  await button(mor, 'Alle').click();
  await mor.locator('#hat5-tv_7').click();
  await mor.getByLabel('Rækkefølge').selectOption('best');
  await eventually(
    () => mor.locator('.card').evaluateAll((x) => x.map((e) => e.id)),
    ['tv_7', 'movie_580175'],
  );
  // From the card in the thread: straight to that title, also when it is further down, filtered away or hidden
  const top = async (p, id) => Math.round((await p.locator(id).boundingBox()).y),
    filmLink = link + '&film=movie_580175';
  await far.setViewportSize({ width: 390, height: 500 });
  await button(far, 'Skjul Druk for mig').click();
  await druk(far).waitFor({ state: 'detached' });
  await far.goto(SITE + '?film' + filmLink.slice(filmLink.indexOf('#')));
  await druk(far).waitFor();
  await eventually(async () => (await top(far, '#movie_580175')) < 200, true);
  a.equal(far.url().includes('film='), false);
  await button(far, 'Serier').click();
  await far.evaluate(
    (h) => {
      location.hash = h;
    },
    filmLink.slice(filmLink.indexOf('#')),
  );
  await druk(far).waitFor();
  await far.evaluate(
    (h) => {
      location.hash = h;
    },
    link.slice(link.indexOf('#')) + '&film=movie_404',
  );
  await far.getByText('Den er ikke på listen længere.').waitFor();
  await far.setViewportSize({ width: 390, height: 844 });
  // The same with the list open and something under way: the answer stays, "Fjern" is carried out, and a sheet gives way
  const filmHash = filmLink.slice(filmLink.indexOf('#')),
    jump = (p) =>
      p.evaluate((x) => {
        location.hash = x;
      }, filmHash);
  db.delay = 400;
  await far.locator('#hat3-movie_580175').click();
  await jump(far);
  await far.waitForTimeout(200);
  a.equal(await far.locator('#hat3-movie_580175').getAttribute('aria-pressed'), 'true');
  await far.waitForTimeout(1500);
  db.delay = 0;
  a.equal(await far.locator('#hat3-movie_580175').getAttribute('aria-pressed'), 'true');
  await button(far, 'Mere om Druk').click();
  await far.locator('dialog').waitFor();
  await jump(far);
  await far.locator('dialog').waitFor({ state: 'detached' });
  const mine = far.locator('#tv_7');
  await mine.getByRole('button', { name: /^Fjern/ }).click();
  await mine.waitFor({ state: 'detached' });
  await jump(far);
  await far.waitForTimeout(300);
  a.equal(await mine.count(), 0);
  await button(far, 'Fortryd').click();
  await mine.waitFor();
  await far.locator('#hat2-movie_580175').click();
  await eventually(() => far.locator('#hat2-movie_580175').getAttribute('aria-pressed'), 'true');
  await far.waitForTimeout(200);
  const ny = await phone();
  await ny.goto(filmLink);
  await button(ny, 'Mor').click();
  await druk(ny).waitFor();
  await ny.close();
  await shot(mor, 'list');
  a.ok((await wide(mor)) <= 0, 'the page is wider than the phone');

  // Quick taps end where the last tap left them
  db.delay = 60;
  for (let i = 0; i < 5; i++) await mor.locator('#hat2-tv_7').click();
  await eventually(() => mor.locator('#hat2-tv_7').getAttribute('aria-pressed'), 'true');
  await new Promise((r) => setTimeout(r, 700));
  db.delay = 0;
  const votes = () =>
    Object.values([...db.docs].find(([n]) => n.endsWith('/tv_7'))[1].votes.mapValue.fields)
      .map((v) => v.integerValue)
      .sort();
  a.deepEqual(votes(), ['1', '12']);
  a.equal(await mor.locator('#hat2-tv_7').getAttribute('aria-pressed'), 'true');

  // The last of two quick taps is the one stored, also when the first has to be sent again
  db.aborts = 1;
  await mor.locator('#hat5-tv_7').click();
  await mor.locator('#hat2-tv_7').click();
  await new Promise((r) => setTimeout(r, 1200));
  a.deepEqual(votes(), ['1', '12']);
  a.equal(await mor.locator('#hat2-tv_7').getAttribute('aria-pressed'), 'true');

  // "Fjern" and "Fortryd" lose nothing, not even what somebody answers in between
  await button(mor, 'Fjern Druk for alle').click();
  await druk(mor).waitFor({ state: 'detached' });
  await far.locator('#hat4-movie_580175').click();
  await druk(far).getByLabel('4 af 5 hatte').waitFor();
  await new Promise((r) => setTimeout(r, 200));
  await button(mor, 'Fortryd').click();
  await druk(mor).waitFor();
  await mor.reload();
  await druk(mor).getByLabel('4 af 5 hatte').waitFor();
  await far.locator('#hat2-movie_580175').click();
  await new Promise((r) => setTimeout(r, 200));
  await mor.reload();
  await druk(mor).getByLabel('2 af 5 hatte').waitFor();

  // No connection: the answer is taken back on the screen, and it says so
  const pressed = (id) => mor.locator(id).getAttribute('aria-pressed');
  db.down = true;
  await mor.locator('#hat5-tv_7').click();
  await mor.getByText('Ingen forbindelse. Du ser listen').waitFor();
  a.deepEqual([await pressed('#hat5-tv_7'), await pressed('#hat2-tv_7')], ['false', 'true']);
  db.down = false;
  await mor.reload();
  await druk(mor).getByLabel('2 af 5 hatte').waitFor();

  // The demo on the same phone leaves the real list alone, and the family's link leads out of it
  await mor.goto(SITE + '?d#demo');
  await button(mor, 'Skjul Druk for mig').click();
  await druk(mor).waitFor({ state: 'detached' });
  await button(mor, 'Du er Far. Åbn familien').click();
  await button(mor, 'Ida').click();
  await button(mor, 'Du er Ida. Åbn familien').waitFor();
  await mor.evaluate(
    (hash) => {
      location.hash = hash;
    },
    link.slice(link.indexOf('#')),
  );
  await button(mor, 'Du er Mor. Åbn familien').waitFor();
  await druk(mor).waitFor();

  // An answer waiting to be saved stays with whoever gave it, also when somebody else takes the phone
  const answers = (id) =>
    Object.fromEntries(
      Object.entries([...db.docs].find(([n]) => n.endsWith('/' + id))[1].votes.mapValue.fields).map(
        ([p, v]) => [p, v.integerValue],
      ),
    );
  const before = answers('tv_7'),
    morId = await mor.evaluate(
      () => Object.entries(localStorage).find(([k]) => k.endsWith(':/me') || k.endsWith('/me'))[1],
    );
  db.delay = 250;
  await mor.locator('#hat3-tv_7').click();
  await mor.locator('#hat5-tv_7').click();
  await button(mor, 'Du er Mor. Åbn familien').click();
  await button(mor, 'Far').click();
  await new Promise((r) => setTimeout(r, 1500));
  db.delay = 0;
  a.deepEqual(answers('tv_7'), Object.assign({}, before, { [morId]: '15' }));
  await button(mor, 'Du er Far. Åbn familien').click();
  await button(mor, 'Mor').click();

  // Adding belongs to whoever tapped, also when the title turns out to be there and somebody else has taken the phone
  const stored = (id) => [...db.docs.keys()].some((n) => n.endsWith('/' + id)),
    pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const add = async (p, text, name) => {
    await button(p, 'Anbefal noget').click();
    await p.getByLabel('Søg efter').fill(text);
    await button(p, 'Tilføj ' + name).waitFor();
  };
  const farId = await far.evaluate(
    () => Object.entries(localStorage).find(([k]) => k.endsWith('/me'))[1],
  );
  await add(mor, 'kærl', 'Kærlighed for voksne');
  await add(far, 'kærl', 'Kærlighed for voksne');
  await button(far, 'Tilføj Kærlighed for voksne').click();
  await eventually(async () => stored('movie_9'), true);
  db.delay = 200;
  await button(mor, 'Tilføj Kærlighed for voksne').click();
  await button(mor, 'Luk').click();
  await button(mor, 'Du er Mor. Åbn familien').click();
  await button(mor, 'Far').click();
  await pause(1800);
  db.delay = 0;
  a.deepEqual(answers('movie_9'), { [farId]: '1', [morId]: '1' });
  await button(mor, 'Du er Far. Åbn familien').click();
  await button(mor, 'Mor').click();
  await mor.locator('#hat5-movie_9').waitFor();
  a.equal(
    await mor.locator('#want-movie_9').count(),
    0,
    'whoever recommends it too is not asked to want it',
  );

  // Shutting the app right after "Fjern" leaves the title; nothing removes it behind anybody's back later
  await button(mor, 'Fjern Druk for alle').click();
  await mor.reload();
  await druk(mor).waitFor();
  await pause(400);
  a.ok(stored('movie_580175'));
  // A removal that fails while the phone is put away brings the title back, and says so when the phone is taken out
  const away = (hidden) =>
    mor.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { value: h, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  db.down = true;
  await button(mor, 'Fjern Druk for alle').click();
  await away(true);
  await pause(400);
  db.down = false;
  await away(false);
  await mor.getByText('Ingen forbindelse. Prøv igen om lidt.').waitFor();
  await druk(mor).waitFor();
  a.ok(stored('movie_580175'));
  // Put away with a connection, it is removed
  await button(mor, 'Fjern Druk for alle').click();
  await away(true);
  await eventually(async () => stored('movie_580175'), false);
  await away(false);
  await druk(mor).waitFor({ state: 'detached' });
  // Two removals right after each other, with the app open: the first is done at once, the second when "Fortryd" has run out
  await far.reload();
  await far.locator('#movie_9').waitFor();
  await add(far, 'druk', 'Druk');
  await button(far, 'Tilføj Druk').click();
  await eventually(async () => stored('movie_580175'), true);
  await druk(far).waitFor();
  await button(far, 'Fjern Kærlighed for voksne for alle').click();
  await button(far, 'Fjern Druk for alle').click();
  await eventually(async () => stored('movie_9'), false);
  a.ok(stored('movie_580175'), 'removed before "Fortryd" had run out');
  await button(far, 'Fortryd').waitFor({ state: 'detached', timeout: 10000 });
  await eventually(async () => stored('movie_580175'), false);
  await mor.goto(SITE + '?x#familie=' + 'A'.repeat(22));
  await mor.getByText('Linket passer ikke').waitFor();

  // The demo, also on a small phone
  const demo = await phone();
  await demo.setViewportSize({ width: 320, height: 640 });
  await demo.goto(SITE + '#demo');
  await demo.locator('.card').first().waitFor();
  a.equal(await demo.locator('.card').count(), 5);
  a.ok((await wide(demo)) <= 0, 'the demo is wider than a small phone');
  const big = await phone();
  await big.goto(SITE + '#demo');
  await big.locator('.card').first().waitFor();
  await shot(big, 'demo');
  await button(demo, 'Skjul Druk for mig').click();
  await button(demo, 'Mere om Slow Horses').click();
  await button(demo, 'Fortryd').click();
  await druk(demo).waitFor(); // still within reach with a sheet on top
  await button(demo, 'Luk').click();
  await demo.locator('dialog').waitFor({ state: 'detached' });
  await demo.locator('#movie_2').scrollIntoViewIfNeeded();
  await demo.getByText('Streames på Disney Plus m.fl.', { exact: true }).waitFor();
  await demo.locator('#movie_2').getByText('Stor opbakning').waitFor();
  await button(demo, 'Mere om Klaus').click();
  await demo.getByText('J.K. Simmons').waitFor();
  a.ok(
    await demo.locator('.inside').evaluate((e) => e.scrollWidth <= e.clientWidth),
    'the sheet is wider than a small phone',
  );
  await button(demo, 'Luk').click();
  await button(demo, 'Du er Far. Åbn familien').click();
  await shot(demo, 'family');
  a.deepEqual(errors, []);
  a.ok(
    asked.length &&
      !asked.some((x) => x.includes('api.themoviedb.org') || x.includes(link.split('=')[1])),
    'the browser must never ask TMDB itself, nor put the family code in an address',
  );
  await browser.close();
  db.close();
  console.log('two phones, one list: all as it should be');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
