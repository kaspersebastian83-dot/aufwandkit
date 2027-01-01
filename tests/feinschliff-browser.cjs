// BelegKit 1.19.0 – Feinschliff: fünf Stellen, an denen Mengen still falsch in die Abrechnung gingen. Im echten Browser, Projektordner im
// Origin Private File System, alle Daten erfunden.  NODE_PATH=… node tests/feinschliff-browser.cjs chromium
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const pw = require('playwright'), name = process.argv[2] || 'chromium', root = path.resolve(__dirname, '..'), PROJ = '99.9002 Musterstadt';
const server = http.createServer((q, a) => {
  const u = new URL(q.url, 'http://x').pathname;
  if (u === '/leer'){ a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<title>leer</title>'); }
  const f = path.join(root, decodeURIComponent(u).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' }); a.end(fs.readFileSync(f));
});
const proben = (k, o = {}) => Array.from({ length: k }, (_, i) => Object.assign({ id: 'x' + i, _nr: i + 1, z2: 'EG Raum ' + (i + 1), matrix: 'Wischprobe' }, o));
const zeile = (id, o) => Object.assign({ id, datum: '2026-12-08', art: 'ort', rolle: 'Sachverständiger', stunden: '5,5', km: '', spesen: '', hotelAnzahl: '', hotelBetrag: '', notiz: '' }, o);
const pos = (key, titel, nr, text, einheit, preis) => ({ key, titel, nr, text, einheit, preis });
const DATEN = {
  einst: { format: 'aufwandkit-einstellungen', version: 1, geaendert: '2026-12-01T08:00:00.000Z', geaendertVon: 'MUS',
    positionen: [pos('sv1', 1, '1.007', 'Sachverständiger', 'Std.', '100'), pos('pn1', 1, '1.006', 'Probenehmer', 'Std.', '60'), pos('km', 1, '1.004', 'Fahrkosten', 'km', '0,50'), pos('spesen', 1, '1.005', 'Tagesspesen', 'Tage', '20'), pos('hotel', 1, '1.002', 'Übernachtungen', 'psch', ''),
      pos('lab-pak', 2, '2.001', 'Analyse(n) auf PAK', 'Stk.', '90'), pos('lab-asb', 2, '2.010', 'Asbestanalyse(n)', 'Stk.', '70'), pos('sv3', 3, '3.001', 'Sachverständiger', 'Std.', '100'), pos('pn3', 3, '3.003', 'Probenehmer', 'Std.', '60'), pos('neben', 3, '3.002', 'Nebenkosten', 'psch', '')],
    zuordnung: { 'pak-wisch': 'lab-pak', 'asbest-material': 'lab-asb' }, personen: [{ kuerzel: 'MUS', name: 'M. Muster', rolle: 'Sachverständiger' }, { kuerzel: 'TES', name: 'T. Test', rolle: 'Probenehmer' }], saetze: { seite: '2', foto: '1', pauschale: '10' } },
  labelkit: { version: '5.21.0', proben: proben(12), chloridProben: [], asbestProben: proben(4, { matrix: 'Putz' }), sonstigeProben: [] },
  zeiten: [zeile('m1', { km: '184' }), zeile('m2', { art: 'buero', datum: '2026-12-14', stunden: '6,5' })],
};

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await pw[name].launch(), fehler = [];
  const oeffnen = async (kz = 'MUS', tab = 'zeiten') => {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'de-DE', serviceWorkers: 'block' }); await c.route(/https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => fehler.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(base + 'leer');
    await p.evaluate(async ({ D, PROJ, kz, tab }) => {
      localStorage.setItem('mosaik-kuerzel', kz); localStorage.setItem('aufwandkit-tab', tab);
      const w = async (d, n, t) => { const x = await (await d.getFileHandle(n, { create: true })).createWritable(); await x.write(typeof t === 'string' ? t : JSON.stringify(t)); await x.close(); }, u = (d, n) => d.getDirectoryHandle(n, { create: true });
      const a = await u(await navigator.storage.getDirectory(), 'Archiv'), pr = await u(a, PROJ), abr = await u(pr, 'Abrechnung');
      await w(a, '_AufwandKit-Einstellungen.json', D.einst);
      await w(abr, 'Aufwand_MUS.json', { format: 'aufwandkit-zeiten', version: 1, projekt: '99.9002', kuerzel: 'MUS', eintraege: D.zeiten });
      await w(abr, '_Abrechnung.json', { format: 'aufwandkit-projekt', version: 1, berichte: { '1. Mitteilung': { abrechnen: true, seiten: '14' } } });
      await w(await u(pr, 'Laboraufträge'), '99.9002_08.12.2026_Daten.json', D.labelkit);
      await w(await u(pr, 'Mitteilungen'), '1. Mitteilung.pdf', '%PDF-1.7\n' + Array.from({ length: 18 }, (_, i) => `${i + 1} 0 obj<</Type /Page>>endobj`).join('\n'));
      await new Promise((ok, no) => { const q = indexedDB.open('mosaik-suite', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = no; q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(a, 'archiv'); t.oncomplete = () => { q.result.close(); ok(); }; t.onerror = no; }; });
    }, { D: DATEN, PROJ, kz, tab });
    await p.goto(base + 'index.html#projekt=' + encodeURIComponent(PROJ)); await p.locator('#seite .karte').first().waitFor();
    p.reiter = t => p.locator(`button[data-tab="${t}"]`).click();
    p.status = re => p.waitForFunction(s => new RegExp(s).test(document.getElementById('status').textContent), re.source);
    p.text = async sel => (await p.locator(sel).innerText()).replace(/\s+/g, ' ');
    p.json = (...weg) => p.evaluate(async weg => { let d = await navigator.storage.getDirectory(); for (const n of ['Archiv', ...weg.slice(0, -1)]) d = await d.getDirectoryHandle(n); return JSON.parse(await (await (await d.getFileHandle(weg.at(-1))).getFile()).text()); }, weg);
    return p;
  };
  const gelb = l => l.evaluate(el => el.closest('td').classList.contains('pflicht-offen'));

  const seiten = async () => { // 1. Seitenzahl ≠ PDF
    const p = await oeffnen('MUS', 'abrechnung'), ber = async () => (await p.json(PROJ, 'Abrechnung', '_Abrechnung.json')).berichte['1. Mitteilung'];
    assert.match(await p.text('#aHinweise'), /Bericht „1\. Mitteilung“: Eingetragen sind 14 Seiten, die PDF hat 18\. ?18 übernehmen ?14 ist richtig/);
    await p.reiter('bericht'); const feld = p.locator('[data-seiten="0"]');
    assert.equal(await gelb(feld), true); assert.match(await p.text('#bRows'), /Eingetragen 14, die PDF hat 18\./);
    await p.reiter('abrechnung'); await p.locator('button[data-wert="bleibt"]').click(); await p.locator('.ok', { hasText: 'Keine offenen Punkte' }).waitFor();
    assert.deepEqual([(await ber()).seiten, (await ber()).seitenGeprueft], ['14', { seiten: 14, pdf: 18 }]);
    await p.locator('#bNeu').click(); await p.locator('.ok', { hasText: 'Keine offenen Punkte' }).waitFor();   // bestätigt bleibt bestätigt
    await p.reiter('bericht'); assert.equal(await gelb(feld), false);
    await feld.fill('13'); await feld.press('Tab'); await p.status(/^✓ gespeichert/); assert.equal(await gelb(feld), true, 'andere Zahl: wieder fragen');
    await feld.fill('18 S.'); await feld.press('Tab'); await p.status(/Seitenzahl nicht gespeichert/);
    assert.match(await p.text('#bRows'), /„18 S\.“ ist nicht gespeichert – bitte nur die Zahl\. Es gilt weiter 13\./); assert.equal((await ber()).seiten, '13');
    await p.reiter('abrechnung'); await p.locator('button[data-wert="pdf"]').click(); await p.locator('.ok', { hasText: 'Keine offenen Punkte' }).waitFor();
    assert.deepEqual([(await ber()).seiten, (await ber()).seitenQuelle], ['18', 'PDF gezählt']); assert.match(await p.text('table.abr'), /18 Berichtsseiten/);
    await p.context().close();
  };
  const zuordnung = async () => { // 2. Zuordnung: an der Liste, Rückgängig, Abrechnung nennt es
    const p = await oeffnen('MUS', 'proben'), sel = p.locator('select[data-kat="asbest-material"]'), wert = async () => (await p.json('_AufwandKit-Einstellungen.json')).zuordnung['asbest-material'];
    assert.equal(await p.locator('.zuordnote').count(), 0);
    await sel.focus(); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');   // zwei Schritte: 2.010 → 2.001 → nicht abrechnen
    await p.locator('.zuordnote', { hasText: 'nicht abrechnen' }).waitFor();
    assert.match(await p.text('.zuordnote'), /^Gilt jetzt für alle Projekte: nicht abrechnen \(vorher 2\.010\) Rückgängig$/); assert.equal(await wert(), '-');
    await p.reiter('abrechnung'); assert.match(await p.text('tr.nicht'), /Nicht abgerechnet: 4 Asbest – Materialproben/); assert.doesNotMatch(await p.text('table.abr'), /2\.010/);
    await p.reiter('proben'); await p.locator('button[data-zurueck]').click(); await p.locator('.zuordnote').waitFor({ state: 'detached' });
    assert.equal(await wert(), 'lab-asb'); assert.equal(await sel.inputValue(), 'lab-asb');
    await sel.selectOption(''); await p.locator('.zuordnote', { hasText: 'nicht zugeordnet (vorher 2.010)' }).waitFor(); assert.equal(await wert(), undefined);
    await p.locator('button[data-zurueck]').click(); await p.locator('.zuordnote').waitFor({ state: 'detached' }); assert.equal(await wert(), 'lab-asb');
    await p.reiter('abrechnung'); assert.match(await p.text('table.abr'), /2\.010/); assert.equal(await p.locator('tr.nicht').count(), 0);
    // Speichern scheitert: die Liste zeigt wieder, was gilt
    await p.reiter('proben'); await p.evaluate(() => { window.jsonAendern = async () => { throw Error('gesperrt'); }; });
    await sel.selectOption('-'); await p.status(/^Nicht gespeichert: gesperrt/); assert.equal(await sel.inputValue(), 'lab-asb'); assert.equal(await p.locator('.zuordnote').count(), 0);
    // zwei schnelle Änderungen, beide scheitern: zurück zum gespeicherten Wert, nicht zur ersten ungespeicherten Auswahl
    const fehlversuch = await p.evaluate(async () => { let n = 0; window.jsonAendern = async () => { await new Promise(r => setTimeout(r, 60)); n++; throw Error('gesperrt'); };
      const el = document.querySelector('select[data-kat="asbest-material"]'); for (const w of ['lab-pak', '-']){ el.value = w; el.dispatchEvent(new Event('change', { bubbles: true })); }
      while (n < 2) await new Promise(r => setTimeout(r, 20)); await new Promise(r => setTimeout(r, 50)); return el.value; });
    assert.equal(fehlversuch, 'lab-asb'); await p.reiter('abrechnung'); assert.match(await p.text('table.abr'), /2\.010/);
    await p.context().close();
  };
  const rolle = async () => { // 3. Kürzel nicht unter „Personen“
    const p = await oeffnen('NEU'), eintrag = async () => (await p.json(PROJ, 'Abrechnung', 'Aufwand_NEU.json')).eintraege[0];
    await p.locator('#zNeu').click(); const sel = p.locator('#zRows select[data-f="rolle"]');
    assert.equal(await sel.evaluate(e => e.selectedOptions[0].textContent), '— bitte wählen —'); assert.equal(await gelb(sel), true); assert.match(await p.text('#zRolleInfo'), /NEU steht nicht unter/);
    await p.locator('#zRows [data-f="stunden"]').fill('8'); await p.status(/– 1 Angabe wird nicht gezählt$/);
    assert.deepEqual([(await eintrag()).rolle, (await eintrag()).rolleOffen], [undefined, true]);
    await p.reiter('abrechnung'); assert.match(await p.text('#aHinweise'), /Rolle fehlt – 8 Stunden nicht mitgezählt/); assert.doesNotMatch(await p.text('table.abr'), /13,5/);
    await p.reiter('zeiten'); await sel.selectOption('Probenehmer'); await p.status(/^✓ gespeichert in .*“$/); assert.equal(await gelb(sel), false);
    assert.deepEqual([(await eintrag()).rolle, (await eintrag()).rolleOffen], ['Probenehmer', undefined]);
    await p.reiter('abrechnung'); assert.match(await p.text('table.abr'), /1\.006 Probenehmer Zeiten \(Ortstermin\) 8 Std\./); await p.context().close();
    const q = await oeffnen('TES'); await q.locator('#zNeu').click(); const s2 = q.locator('#zRows select[data-f="rolle"]');   // eingetragen: wie bisher
    assert.equal(await s2.inputValue(), 'Probenehmer'); assert.equal(await s2.locator('option').count(), 2); assert.equal(await gelb(s2), false); assert.equal(await q.locator('#zRolleInfo').count(), 0); await q.context().close();
  };
  const angaben = async () => { // 4. Angaben, die nicht zählen
    const p = await oeffnen(), z = p.locator('#zRows tr').first(), std = z.locator('[data-f="stunden"]'), km = z.locator('[data-f="km"]');
    await std.fill(''); await std.pressSequentially('7:30'); assert.equal(await z.locator('.feldnote').count(), 0, 'beim Tippen noch keine Notiz');
    await std.press('Tab'); assert.match(await p.text('#zRows tr:first-child'), /bitte 7,5/); assert.equal(await gelb(std), true);
    await km.fill('184 km'); await p.status(/^✓ gespeichert in .* – 2 Angaben werden nicht gezählt$/); assert.match(await p.text('#zRows tr:first-child'), /nur die Zahl/);
    assert.equal(await p.locator('#status').getAttribute('class'), 'teil'); assert.match(await p.text('#kollegen'), /2 nicht gezählt/);
    await std.fill('7,5'); assert.equal(await gelb(std), false, 'berichtigt: sofort wieder normal'); await km.fill('184'); await p.status(/^✓ gespeichert in .*“$/); assert.equal(await p.locator('.feldnote').count(), 0);
    await std.fill(''); assert.equal(await gelb(std), true, 'leere Pflichtangabe wie bisher'); await p.context().close();
  };
  const stand = async () => { // 5. alter Stand beim Büro
    const p = await oeffnen('MUS', 'abrechnung'); assert.equal(await p.locator('#standAlt').count(), 0, 'noch kein Stand: keine Notiz');
    await p.locator('#aStand').click(); await p.status(/✓ Stand gespeichert/); assert.equal(await p.locator('#standAlt').count(), 0);
    await p.reiter('zeiten'); await p.locator('#zRows tr').nth(1).locator('[data-f="stunden"]').fill('9,5'); await p.status(/^✓ gespeichert in/); await p.reiter('abrechnung');
    assert.match(await p.text('#standAlt'), /Das Büro hat noch den alten Stand \(.+\)\. Seitdem geändert: 3\.001 Sachverständiger 6,5 → 9,5 Std\./);
    await p.locator('#bNeu').click(); await p.locator('#standAlt').waitFor();   // auch nach dem Neulesen von der Platte
    await p.locator('#aStandOben').click(); await p.status(/✓ Stand gespeichert: .*_2\.json/); assert.equal(await p.locator('#standAlt').count(), 0);
    await p.locator('#bNeu').click(); await p.locator('#aStand').waitFor(); assert.equal(await p.locator('#standAlt').count(), 0);
    await p.locator('button[data-wert="bleibt"]').click(); await p.locator('#standAlt').waitFor();   // Mengen gleich, BüroKit fragt trotzdem nach
    assert.match(await p.text('#standAlt'), /wurde noch einmal gespeichert: Berichtsangaben\. Die Mengen sind gleich, BüroKit fragt trotzdem nach\./);
    await p.locator('#aStandOben').click(); await p.status(/✓ Stand gespeichert: .*_3\.json/); assert.equal(await p.locator('#standAlt').count(), 0); await p.context().close();
  };
  try{ await Promise.all([seiten(), zuordnung(), rolle(), angaben(), stand()]); assert.deepEqual(fehler, []); console.log('OK Feinschliff 1.19.0: Seitenzahl, Zuordnung, Rolle, Angaben, Stand'); }
  finally{ await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
