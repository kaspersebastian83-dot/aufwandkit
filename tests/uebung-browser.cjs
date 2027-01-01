// BelegKit 1.18.1 – Fehlersuche Dezember 2026, Lauf 2 (G4): Übungsband im echten Browser. Erfundenes Archiv im OPFS, nie echte Daten.
//  • Rotes Band „ÜBUNG – du arbeitest im Übungsordner …“ mit Link zur Projektzentrale nur in einer echten Übung: es gibt „archiv-echt“
//    UND der Archivordner von BelegKit liegt genau in _Spektron-Uebung/Übung … (wie BüroKit 1.13.1, Funktion uebungPruefen).
//  • Kein Band mit normalem Archiv, mit „archiv-echt“ neben dem echten Archiv, ohne „archiv-echt“, bei _Spektron-Uebung selbst oder tiefer.
//  • Ordner von Hand gewählt: anderer Ordner → Band weg (nur „archiv“ wird geschrieben, wie bisher), Übungsordner → Band.
//  • BelegKit schreibt beim Erkennen nichts in die Browser-Datenbank (put/add/delete/clear mitgezählt, Vergleich mit 1.18.0).
//  • Ohne Übung sieht die Seite aus wie BelegKit 1.18.0 (Git-Historie, GIT_HISTORIE_PFLICHT=1); MOSAIK-LEISTE byte-gleich.
//  • Mit ../projektzentrale daneben (PROJEKTZENTRALE_PFLICHT=1): echte Übung der Projektzentrale – Band; nach „Übung beenden“ und
//    Neuladen kein Band.
// node tests/uebung-browser.cjs [chromium]
process.env.TZ = 'Europe/Berlin';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), http = require('node:http'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '..'), browserName = process.argv[2] || 'chromium';
const PZ = ['projektzentrale', 'Projektzentrale'].map(n => path.join(root, '..', n)).find(d => fs.existsSync(path.join(d, 'index.html'))) || '';
const ALT = '8984e13';   // BelegKit 1.18.0
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const BAND = 'ÜBUNG – du arbeitest im Übungsordner. Deine echten Projekte siehst du nach „Übung beenden“ in der Projektzentrale. Projektzentrale öffnen ↗';
const A = 'Mosaik Archivordner', PROJ = '26.0612 Teststraße Köln Ric', UPROJ = '26.9901 ÜBUNG Musterstraße Musterstadt Nad';
const ok = s => console.log(`OK ${browserName}: ${s}`);
let browser, server, altRoot = '';

(async () => {
  try{ altRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'belegkit-1.18.0-')); execFileSync('sh', ['-c', `git -C "${root}" archive ${ALT} | tar -x -C "${altRoot}"`], { stdio: 'ignore' }); }
  catch(e){ if (process.env.GIT_HISTORIE_PFLICHT) throw Error(`BelegKit 1.18.0 (${ALT}) nicht in der Git-Historie`); fs.rmSync(altRoot, { recursive: true, force: true }); altRoot = ''; console.log('(BelegKit 1.18.0 nicht in der Git-Historie – Vergleich übersprungen)'); }
  if (!PZ){ if (process.env.PROJEKTZENTRALE_PFLICHT) throw Error('Projektzentrale fehlt neben BelegKit (../projektzentrale)'); console.log('(Projektzentrale nicht daneben – echte Übung übersprungen)'); }
  server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const [b, rel] = p.startsWith('/aufwandkit/') ? [root, p.slice(12)] : p.startsWith('/alt/') && altRoot ? [altRoot, p.slice(5)] : p.startsWith('/Projektzentrale/') && PZ ? [PZ, p.slice(17)] : [null, ''];
    const f = b && path.join(b, rel || 'index.html');
    if (!f){ res.writeHead(200, { 'content-type': TYP['.html'] }); return res.end('<!doctype html><title>Testziel</title>'); }   // aidkit, teamkit, rueckmeldung …
    if (!f.startsWith(b) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = p => `http://127.0.0.1:${server.address().port}${p}`;
  browser = await playwright[browserName].launch();
  if (PZ) require(path.join(PZ, 'tests', 'spektron-start-test.cjs'))(browser, '26.0560');
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  // Schreibzugriffe auf die Browser-Datenbank mitzählen: [Store, Art, Schlüssel]
  await ctx.addInitScript(() => {
    try{ localStorage.setItem('mosaik-kuerzel', 'RIC'); }catch(e){}
    window.__idb = [];
    for (const m of ['put', 'add', 'delete', 'clear']){ const o = IDBObjectStore.prototype[m]; IDBObjectStore.prototype[m] = function(...a){ window.__idb.push([this.name, m, m === 'put' || m === 'add' ? a[1] : a[0]]); return o.apply(this, a); }; }
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(url('/aufwandkit/manifest.webmanifest'));

  /* ---------- erfundenes Archiv: ein echtes Projekt, ein Übungsordner mit Runde, wie die Projektzentrale ihn anlegt ---------- */
  await page.evaluate(async ([A, PROJ, UPROJ]) => {
    const r = await navigator.storage.getDirectory(); for await (const [k] of r.entries()) await r.removeEntry(k, { recursive: true });
    const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
    const liste = JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ric', appKuerzel: 'RIC', name: 'Rita Beispiel', aktiv: true }, { ordnerKuerzel: 'Nad', appKuerzel: 'NAD', name: 'Nadine Test', aktiv: true }] });
    const zeiten = (nr, k) => JSON.stringify({ format: 'aufwandkit-zeiten', version: 1, projekt: nr, kuerzel: k, eintraege: [{ id: 't1', datum: '2026-11-27', art: 'ort', rolle: 'Sachverständiger', stunden: '4,5', km: '84', spesen: '1', hotelAnzahl: '', hotelBetrag: '', notiz: '' }] }, null, 2) + '\n';
    const a = await r.getDirectoryHandle(A, { create: true });
    await put(a, '_Spektron-Mitarbeiter.json', liste);
    const p = await a.getDirectoryHandle(PROJ, { create: true }), ps = await p.getDirectoryHandle('_Spektron', { create: true });
    await put(ps, '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: '26.0612', objekt: 'Erfunden, Teststraße 1, 50999 Köln', nutzung: 'Wohnen' }));
    await put(await ps.getDirectoryHandle('BelegKit', { create: true }), 'Aufwand_RIC.json', zeiten('26.0612', 'RIC'));
    const uo = await a.getDirectoryHandle('_Spektron-Uebung', { create: true }), u = await uo.getDirectoryHandle('Übung Nad', { create: true });
    await put(u, '_Spektron-Mitarbeiter.json', liste);
    const up = await u.getDirectoryHandle(UPROJ, { create: true }), us = await up.getDirectoryHandle('_Spektron', { create: true });
    await put(us, '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: '26.9901', objekt: 'ÜBUNG – Einfamilienhaus, Musterstraße 12, 12345 Musterstadt', uebung: true }));
    await put(await us.getDirectoryHandle('BelegKit', { create: true }), 'Aufwand_MUSTER.json', zeiten('26.9901', 'MUSTER'));
    await u.getDirectoryHandle('Unterordner', { create: true });
    await uo.getDirectoryHandle('U\u0308bung Ben', { create: true });   // Name in NFD (wie macOS/manche Laufwerke)
    await a.getFileHandle('datei', { create: true });
  }, [A, PROJ, UPROJ]);

  /** Griffe in die Browser-Datenbank legen (wie die Projektzentrale): archiv / archiv-echt; null = Schlüssel löschen */
  const griffe = (archiv, echt) => page.evaluate(async ([A, archiv, echt]) => {
    const a = await (await navigator.storage.getDirectory()).getDirectoryHandle(A);
    const h = async rel => { if (rel == null) return null; let d = a; for (const t of rel) d = await d.getDirectoryHandle(t); return d; };
    const [ha, he] = [await h(archiv), await h(echt)];
    await new Promise((ok, no) => { const q = indexedDB.open('mosaik-suite', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => no(q.error);
      q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'), s = t.objectStore('kv'); ha ? s.put(ha, 'archiv') : s.delete('archiv'); he ? s.put(he, 'archiv-echt') : s.delete('archiv-echt'); s.delete('zuletzt'); t.oncomplete = () => { q.result.close(); ok(); }; }; });
  }, [A, archiv, echt]);
  const kvNamen = () => page.evaluate(() => new Promise(ok => { const q = indexedDB.open('mosaik-suite'); q.onsuccess = () => { const s = q.result.transaction('kv').objectStore('kv'), o = {};
    const g = k => new Promise(r => { const x = s.get(k); x.onsuccess = () => r(x.result ? x.result.name : null); });
    Promise.all(['archiv', 'archiv-echt'].map(async k => o[k] = await g(k))).then(() => { q.result.close(); ok(o); }); }; }));
  /** BelegKit (oder 1.18.0 unter /alt/) mit Projekt öffnen und warten, bis das Projekt eingelesen ist */
  const oeffnen = async (projekt, wo = '/aufwandkit/') => {
    await page.goto(url('/leer/'));   // so lädt das nächste goto immer neu (nur ein anderes Fragment lädt nicht neu)
    await page.goto(url(wo + 'index.html' + (projekt ? '#projekt=' + encodeURIComponent(projekt) : '')));
    if (projekt) await page.locator('#inhalt .tabs, #inhalt .karte h2').first().waitFor({ timeout: 15000 });
    else await page.locator('#pListe, #inhalt .leer').first().waitFor({ timeout: 15000 });
    await page.waitForFunction(() => document.getElementById('mosaikLeiste'), null, { timeout: 15000 });
    // Mit Projekt merkt sich die Leiste es in „zuletzt“ (griffe() hat den Eintrag vorher gelöscht) – auf dieses Schreiben warten,
    // nicht auf eine feste Zeit: unter Last kam es sonst einmal nach dem Vergleich (Schreibzugriffe 1.18.1 ≠ 1.18.0, nur im Test).
    if (projekt) await page.waitForFunction(() => window.__idb.some(e => e[2] === 'zuletzt'), null, { timeout: 15000 });
    await page.waitForTimeout(500);   // Einlesen fertig
  };
  const band = async () => (await page.locator('#uebungBand').count()) ? (await page.locator('#uebungBand').innerText()).replace(/\s+/g, ' ').trim() : null;
  const idb = () => page.evaluate(() => window.__idb);
  // Vergleich mit 1.18.0: welche Schreibzugriffe (ohne Wiederholungen) – die (unveränderte) Leiste merkt sich „zuletzt“ je nach
  // Zeitpunkt einmal oder zweimal (zwei Aktualisierungen überlappen); das ist kein Unterschied zwischen den Fassungen.
  const arten = l => [...new Set(l.map(e => JSON.stringify(e)))].sort();
  const KEINE_GRIFFE = e => !['archiv', 'archiv-echt'].includes(e[2]);

  /* ---------- ohne Übung: wie 1.18.0, kein Band ---------- */
  await griffe([], null);
  const bild = async () => page.evaluate(() => {
    const b = document.body.cloneNode(true); b.querySelector('#wasserzeichen').remove(); b.querySelectorAll('script').forEach(x => x.remove());   // nur die Seite, nicht der Programmtext
    // gewollte Unterschiede seit 1.18.2: „1 Eintrag“ statt „1 Einträge“; Statuszeile beim Öffnen geleert (leeres class)
    return b.innerHTML.replace(/1\.(18|19)\.\d+/g, 'X').replace('>1 Einträge ·', '>1 Eintrag ·').replace(/ class="">/g, '>').replace(/\/(alt|aufwandkit)\//g, '/APP/');
  });
  await oeffnen(PROJ); const neuMitProjekt = await bild(), neuIdb = await idb();
  assert.equal(await band(), null, 'normales Archiv: kein Band');
  assert.equal(await page.evaluate(() => document.body.innerText.includes('Übungsordner')), false);
  await griffe([], null); await oeffnen(null); const neuAuswahl = await bild();
  if (altRoot){
    await griffe([], null); await oeffnen(PROJ, '/alt/'); assert.equal(await bild(), neuMitProjekt, 'Projekt offen: Seite wie 1.18.0'); assert.deepEqual(arten(await idb()), arten(neuIdb), 'gleiche Schreibzugriffe wie 1.18.0');
    await griffe([], null); await oeffnen(null, '/alt/'); assert.equal(await bild(), neuAuswahl, 'Projektauswahl: Seite wie 1.18.0');
    const block = t => t.slice(t.indexOf('<!-- MOSAIK-LEISTE:BEGIN -->'), t.indexOf('<!-- MOSAIK-LEISTE:END -->'));
    const [jetzt, vorher] = ['index.html', path.join(altRoot, 'index.html')].map(f => fs.readFileSync(path.isAbsolute(f) ? f : path.join(root, f), 'utf8'));
    assert.ok(block(jetzt).length > 1000); assert.equal(block(jetzt), block(vorher), 'MOSAIK-LEISTE byte-gleich mit 1.18.0');
    ok('ohne Übung: Projekt und Projektauswahl wie BelegKit 1.18.0 (gleiche Seite, gleiche Schreibzugriffe), kein Band; MOSAIK-LEISTE byte-gleich');
  } else ok('ohne Übung: kein Band');

  /* ---------- Übung (Griffe wie die Projektzentrale sie setzt) ---------- */
  await griffe(['_Spektron-Uebung', 'Übung Nad'], []);
  await oeffnen(UPROJ);
  assert.equal(await band(), BAND);
  assert.deepEqual(await page.locator('#uebungBand a').evaluate(e => [e.getAttribute('href'), e.target, e.rel]), ['../Projektzentrale/', 'projektzentrale', '']);
  assert.equal(await page.locator('#uebungBand').getAttribute('role'), 'status');
  assert.deepEqual(await page.evaluate(() => [document.querySelector('body > header').previousElementSibling.id, document.querySelectorAll('#uebungBand').length]), ['uebungBand', 1], 'direkt über dem Kopf von BelegKit');
  const farbe = await page.locator('#uebungBand').evaluate(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]);
  assert.deepEqual(farbe, ['rgb(179, 38, 30)', 'rgb(255, 255, 255)'], 'rot wie BüroKit');
  assert.match(await page.locator('#projekt').textContent(), /^Übung Nad › 26\.9901/);
  const uebIdb = await idb();
  assert.deepEqual(uebIdb.filter(e => !KEINE_GRIFFE(e)), [], 'nie archiv / archiv-echt geschrieben');
  if (altRoot){ await griffe(['_Spektron-Uebung', 'Übung Nad'], []); await oeffnen(UPROJ, '/alt/'); assert.equal(await band(), null, '1.18.0 zeigt kein Band'); assert.deepEqual(arten(uebIdb), arten(await idb()), 'gleiche Schreibzugriffe wie 1.18.0'); }
  assert.deepEqual(await kvNamen(), { archiv: 'Übung Nad', 'archiv-echt': A });
  // auch die Projektauswahl und „Zugriff erlauben“ (ohne Projekt) zeigen das Band
  await oeffnen(null); assert.equal(await band(), BAND);
  for (let i = 0; i < 3; i++){ await page.reload(); await page.locator('#pListe .pz').first().waitFor(); }
  assert.equal(await page.locator('#uebungBand').count(), 1, 'nach mehrfachem Neuladen genau ein Band');
  assert.deepEqual((await idb()).filter(e => !KEINE_GRIFFE(e)), []);
  // Breite 390 px: Band bricht um, nichts läuft seitlich heraus
  await page.setViewportSize({ width: 390, height: 800 });
  // (die Projektauswahl selbst ist schon in 1.18.0 breiter als 390 px – geprüft wird nur das Band)
  assert.deepEqual(await page.locator('#uebungBand').evaluate(e => { const r = e.getBoundingClientRect(); return [e.scrollWidth <= e.clientWidth + 1, r.height > 30]; }), [true, true], 'Band bricht bei 390 px um, nichts abgeschnitten');
  await page.setViewportSize({ width: 1366, height: 900 });
  // Link und ⌂ der Leiste öffnen dasselbe Fenster „projektzentrale“ (nicht zwei Projektzentralen, jede mit „Übung beenden“)
  const [pzFenster] = await Promise.all([ctx.waitForEvent('page'), page.locator('#uebungBand a').click()]);
  await pzFenster.waitForLoadState(); const seiten = ctx.pages().length;
  await page.bringToFront(); await page.locator('#mosaikLeiste .ml-home').click(); await page.waitForTimeout(800);
  assert.equal(ctx.pages().length, seiten, '⌂ nach dem Band-Link: kein zweites Fenster'); await pzFenster.close();
  await page.emulateMedia({ media: 'print' }); assert.equal(await page.locator('#uebungBand').isVisible(), false, 'nicht im Druck'); await page.emulateMedia({ media: 'screen' });
  ok('Übung: rotes Band direkt über dem Kopf, Wortlaut, Link zur Projektzentrale (eigenes Fenster), auch in der Projektauswahl; nichts in die Browser-Datenbank geschrieben (wie 1.18.0)');

  /* ---------- keine Übung trotz ähnlicher Lage ---------- */
  for (const [beschreibung, archiv, echt] of [
    ['echtes Archiv, „archiv-echt“ liegt noch da (anderer Ordner in einer anderen App gewählt)', [], []],
    ['Übungsordner ohne „archiv-echt“', ['_Spektron-Uebung', 'Übung Nad'], null],
    ['_Spektron-Uebung selbst', ['_Spektron-Uebung'], []],
    ['zu tief (Ordner im Übungsordner)', ['_Spektron-Uebung', 'Übung Nad', 'Unterordner'], []],
    ['„archiv-echt“ ist ein anderer Ordner', ['_Spektron-Uebung', 'Übung Nad'], ['_Spektron-Uebung']],
  ]){
    await griffe(archiv, echt); await oeffnen(null);
    assert.equal(await band(), null, beschreibung);
  }
  // „archiv-echt“ ist eine Datei → kein Band
  await griffe(['_Spektron-Uebung', 'Übung Nad'], null);
  await page.evaluate(async A => { const f = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(A)).getFileHandle('datei');
    await new Promise(ok => { const q = indexedDB.open('mosaik-suite', 1); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(f, 'archiv-echt'); t.oncomplete = () => { q.result.close(); ok(); }; }; }); }, A);
  await oeffnen(null); assert.equal(await band(), null, '„archiv-echt“ ist eine Datei');
  // resolve() scheitert → kein Band, kein Fehler
  await griffe(['_Spektron-Uebung', 'Übung Nad'], []);
  const p4 = await ctx.newPage(); p4.on('pageerror', e => errors.push(e.message));
  await p4.addInitScript(() => { FileSystemDirectoryHandle.prototype.resolve = async () => { throw new DOMException('kaputt', 'NotAllowedError'); }; });
  await p4.goto(url('/aufwandkit/index.html')); await p4.locator('#pListe').waitFor(); await p4.waitForTimeout(500);
  assert.equal(await p4.locator('#uebungBand').count(), 0, 'resolve() scheitert'); await p4.close();
  // Übungsordner mit Namen in NFD → erkannt
  await griffe(['_Spektron-Uebung', 'U\u0308bung Ben'], []); await oeffnen(null); assert.equal(await band(), BAND, 'Name in NFD');
  ok('kein Band: echtes Archiv mit „archiv-echt“, Übungsordner ohne „archiv-echt“, _Spektron-Uebung selbst, zu tief, fremdes „archiv-echt“, „archiv-echt“ als Datei, resolve() scheitert; Übungsordner in NFD erkannt');

  /* ---------- Ordner von Hand gewählt (Knopf „Archivordner wählen …“) ---------- */
  const waehlen = async rel => {
    await page.evaluate(async ([A, rel]) => { const a = await (await navigator.storage.getDirectory()).getDirectoryHandle(A); let d = a; for (const t of rel) d = await d.getDirectoryHandle(t); window.showDirectoryPicker = async () => d; }, [A, rel]);
    await page.locator('#bArchiv').click();
  };
  // a) Übung läuft, Band zu sehen → Wahl eines anderen Ordners → Band weg. In der Oberfläche gibt es den Knopf „Archivordner wählen …“
  //    nur ohne gespeicherten Ordner; hier wird derselbe Ablauf (zeigeStart('kein') → Klick) im laufenden Fenster aufgerufen.
  await griffe(['_Spektron-Uebung', 'Übung Nad'], []); await oeffnen(null); assert.equal(await band(), BAND);
  await page.evaluate(() => { window.__idb.length = 0; zeigeStart('kein'); });
  await waehlen([]); await page.locator('#pListe .pz').first().waitFor();
  await page.waitForFunction(() => !document.getElementById('uebungBand'), null, { timeout: 5000 });
  assert.deepEqual(await idb(), [['kv', 'put', 'archiv']], 'nur „archiv“ (wie bisher beim Wählen), nie „archiv-echt“');
  assert.deepEqual(await kvNamen(), { archiv: A, 'archiv-echt': A }, '„archiv-echt“ unverändert');
  await page.reload(); await page.locator('#pListe .pz').first().waitFor(); await page.waitForTimeout(300);
  assert.equal(await band(), null, 'auch nach dem Neuladen kein Band');
  // b) kein Ordner gespeichert, „archiv-echt“ noch da → Übungsordner von Hand gewählt → Band; anderer Ordner → keins
  await griffe(null, []); await page.goto(url('/aufwandkit/index.html')); await page.locator('#bArchiv').waitFor();
  assert.equal(await band(), null, 'ohne Ordner kein Band');
  await waehlen(['_Spektron-Uebung', 'Übung Nad']); await page.locator('#pListe .pz').first().waitFor();
  await page.locator('#uebungBand').waitFor({ timeout: 5000 }); assert.equal(await band(), BAND);
  await page.evaluate(() => zeigeStart('kein')); await waehlen([]); await page.locator('#pListe .pz').first().waitFor();
  await page.waitForFunction(() => !document.getElementById('uebungBand'), null, { timeout: 5000 });
  assert.deepEqual((await idb()).filter(e => e[2] === 'archiv-echt'), [], 'nie „archiv-echt“');
  ok('von Hand gewählt: anderer Ordner → Band weg (nur „archiv“ geschrieben, wie bisher), Übungsordner → Band; „archiv-echt“ unverändert');

  /* ---------- „Zugriff erlauben“ (nach Browserneustart; im OPFS nachgebildet: erst „prompt“, nach dem Klick „granted“) ---------- */
  await griffe(['_Spektron-Uebung', 'Übung Nad'], []);
  const p3 = await ctx.newPage(); p3.on('pageerror', e => errors.push(e.message));
  await p3.addInitScript(() => { let frei = false; const P = FileSystemHandle.prototype;
    P.queryPermission = async () => frei ? 'granted' : 'prompt'; P.requestPermission = async () => { frei = true; return 'granted'; }; });
  await p3.goto(url('/aufwandkit/index.html#projekt=' + encodeURIComponent(UPROJ)));
  await p3.locator('#bErlauben').waitFor({ timeout: 10000 });
  await p3.locator('#uebungBand').waitFor({ timeout: 5000 });   // schon vor dem Erlauben zu sehen (wie BüroKit)
  await p3.locator('#bErlauben').click();
  await p3.waitForFunction(() => /›/.test(document.getElementById('projekt').textContent), null, { timeout: 10000 });
  assert.equal(await p3.locator('#uebungBand').count(), 1);
  assert.equal((await p3.locator('#uebungBand').innerText()).replace(/\s+/g, ' ').trim(), BAND);
  assert.deepEqual((await p3.evaluate(() => window.__idb)).filter(e => !KEINE_GRIFFE(e)), [], 'nichts an den Griffen');
  await p3.close();
  ok('„Zugriff erlauben“: Band vor und nach dem Erlauben, genau eins, keine Griffe geschrieben');
  assert.deepEqual(errors, []);

  /* ---------- echte Übung der Projektzentrale ---------- */
  if (PZ){
    const c2 = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' });
    await c2.addInitScript(() => {
      try{ localStorage.setItem('willkommen-gelesen', '1'); }catch(e){}
      window.__idb = [];
      for (const m of ['put', 'add', 'delete', 'clear']){ const o = IDBObjectStore.prototype[m]; IDBObjectStore.prototype[m] = function(...a){ window.__idb.push([this.name, m, m === 'put' || m === 'add' ? a[1] : a[0]]); return o.apply(this, a); }; }
    });
    const pz = await c2.newPage(), e2 = []; pz.on('pageerror', e => e2.push(e.message)); pz.on('dialog', d => d.accept());
    await pz.goto(url('/Projektzentrale/manifest.webmanifest'));
    await pz.evaluate(async ([A, PROJ]) => {
      const r = await navigator.storage.getDirectory(); for await (const [k] of r.entries()) await r.removeEntry(k, { recursive: true });
      const a = await r.getDirectoryHandle(A, { create: true });
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      await put(a, '_Spektron-Mitarbeiter.json', JSON.stringify({ format: 'spektron-mitarbeiter', version: 1, personen: [{ ordnerKuerzel: 'Ric', appKuerzel: 'RIC', name: 'Rita Beispiel', aktiv: true }] }));
      const p = await a.getDirectoryHandle(PROJ, { create: true });
      await put(await p.getDirectoryHandle('_Spektron', { create: true }), '_Projekt.json', JSON.stringify({ format: 'mosaik-projekt', version: 1, projektnummer: '26.0612', objekt: 'Erfunden', nutzung: 'Wohnen' }));
      await new Promise((ok, no) => { const q = indexedDB.open('mosaik-suite', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => no(q.error);
        q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(a, 'archiv'); t.oncomplete = () => { q.result.close(); ok(); }; }; });
    }, [A, PROJ]);
    await pz.goto(url('/Projektzentrale/index.html'));
    await pz.locator('#btnMehr').click(); await pz.locator('#btnUebung').click();
    await pz.locator('#dYes', { hasText: 'Anlegen und wechseln' }).click();
    await pz.locator('#uebIch').selectOption('Ric'); await pz.locator('#dYes', { hasText: 'Weiter' }).click();
    await pz.locator('#uebungBand').waitFor({ timeout: 20000 });
    const runde = await pz.evaluate(async A => { const u = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(A)).getDirectoryHandle('_Spektron-Uebung')).getDirectoryHandle('Übung Ric');
      for await (const [n, h] of u.entries()) if (h.kind === 'directory' && /^26\.99\d\d ÜBUNG /.test(n)) return n; }, A);
    assert.ok(runde, 'Übungsrunde angelegt');
    const bk = await c2.newPage(); bk.on('pageerror', e => e2.push(e.message));
    await bk.goto(url('/aufwandkit/index.html#projekt=' + encodeURIComponent(runde)));
    await bk.locator('#uebungBand').waitFor({ timeout: 15000 });
    await bk.waitForFunction(() => /›/.test(document.getElementById('projekt').textContent));
    assert.equal((await bk.locator('#uebungBand').innerText()).replace(/\s+/g, ' ').trim(), BAND);
    assert.equal(await bk.locator('#projekt').textContent(), 'Übung Ric › ' + runde);
    await bk.waitForTimeout(500);
    assert.deepEqual((await bk.evaluate(() => window.__idb)).filter(e => ['archiv', 'archiv-echt'].includes(e[2])), [], 'BelegKit schreibt keine Griffe');
    // „Übung beenden“: ein offenes BelegKit-Fenster bleibt im Übungsordner (Band bleibt, richtig); neu geladen → echtes Archiv, kein Band
    await pz.bringToFront(); await pz.locator('#uebEnde').click(); await pz.waitForFunction(() => !document.getElementById('uebungBand'));
    await bk.bringToFront(); await bk.locator('#bNeu').click(); await bk.waitForTimeout(500);
    assert.equal(await bk.locator('#uebungBand').count(), 1, 'offenes Fenster: Band bleibt bis zum Neuladen');
    await bk.goto(url('/aufwandkit/index.html#projekt=' + encodeURIComponent(PROJ))); await bk.reload();   // neu laden (nur das Fragment zu ändern lädt nicht neu)
    await bk.waitForFunction(() => /›/.test(document.getElementById('projekt').textContent)); await bk.waitForTimeout(500);
    assert.equal(await bk.locator('#uebungBand').count(), 0, 'nach „Übung beenden“ kein Band');
    assert.equal(await bk.locator('#projekt').textContent(), A + ' › ' + PROJ);
    assert.deepEqual(e2, []);
    await c2.close();
    ok('echte Übung der Projektzentrale: Band im Übungsprojekt, keine Griffe geschrieben; nach „Übung beenden“ und Neuladen echtes Projekt ohne Band');
  }
  assert.deepEqual(errors, []);
  console.log('uebung-browser: alle Fälle bestanden');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { if (browser) await browser.close(); if (server) server.close(); if (altRoot) fs.rmSync(altRoot, { recursive: true, force: true }); });
