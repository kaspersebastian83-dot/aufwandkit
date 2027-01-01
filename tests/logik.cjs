// BelegKit – Logik ohne Browser: Kategorien aus LabelKit, Zeiten, Positionen wie in Rechnung 202600542, Hinweise, Seiten, Ausgabe.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('/* AUFWAND-LOGIK-START */'), b = html.indexOf('/* AUFWAND-LOGIK-ENDE */');
assert.ok(a > 0 && b > a, 'Logik gefunden');
const ctx = {};
vm.runInNewContext(html.slice(a, b) + '\nthis.AW = AW;', ctx);
const AW = ctx.AW;
const plain = x => JSON.parse(JSON.stringify(x));

// LabelKit-Daten: 56 PAK-Wischproben, 25 Chlorid-Wischproben (wie in der Rechnung), dazu weitere Arten
const n = (k, o) => Array.from({ length: k }, (_, i) => Object.assign({ id: i, z2: 'Probe ' + i, matrix: 'Wischprobe' }, o));
const daten = {
  proben: [...n(56), ...n(2, { matrix: 'Bauschutt' })],
  chloridProben: [...n(25), ...n(1, { matrix: 'Material (mineralisch)' }), ...n(3, { loeschpulverparameter: true })],
  asbestProben: [...n(4, { matrix: 'Putz' }), ...n(1, { matrix: 'Luft (Raumluft)' })],
  sonstigeProben: [...n(2, { matrix: 'Mischprobe', notiz: 'DepV' }), ...n(1, { matrix: 'Material (mineralisch)', notiz: 'PCB, Schwermetalle' }), ...n(1, { matrix: 'Bauschutt', notiz: 'Schwermetalle + PCB' }), ...n(1, { notiz: '', z2: '' })],
  brandgeruchProben: n(5),
};
const K = AW.kategorien(daten), k = key => (K.find(x => x.key === key) || {}).anzahl;
assert.equal(k('pak-wisch'), 56);
assert.equal(k('pak-material'), 2);
assert.equal(k('chlorid-wisch'), 28, 'Löschpulver-Proben sind auch Chlorid-Wischproben');
assert.equal(k('chlorid-loeschpulver'), 3, 'Zusatzparameter eigens gezählt');
assert.equal(k('chlorid-material'), 1);
assert.equal(k('asbest-material'), 4);
assert.equal(k('asbest-sonstige'), 1);
assert.equal(k('sonstige:depv:misch'), 2, 'DepV-Mischprobe eigene Kategorie');
assert.equal(k('sonstige:pcb'), 2, 'je Parameter eine Analyse: „PCB, Schwermetalle“ und „Schwermetalle + PCB“ = 2× PCB …');
assert.equal(k('sonstige:schwermetalle'), 2, '… und 2× Schwermetalle');
assert.equal(K.find(x => x.key === 'sonstige:pcb').label, 'Sonstige – PCB');
assert.equal(K.filter(x => x.key.startsWith('sonstige:') && x.key.includes(' + ')).length, 0, 'keine Kombi-Kategorien mehr');
{ // Klammern trennen nicht; Paket in einem Begriff bleibt eine Analyse; Doppelte zählen einmal
  const K3 = AW.kategorien({ sonstigeProben: [
    { matrix: 'Bohrkern', notiz: 'MKW (KW-Index C10–C40 und C10–C22)', bkBez: 'EG-WZ-B-1', bkStatus: 'A' },
    { matrix: 'Feststoff', notiz: 'Schwermetalle (As, Pb, Cd); PAK; pak', z2: 'Küche' },
    { matrix: 'Mischprobe', notiz: 'DepV, PAK', z2: 'Container' }] });
  const k3 = key => (K3.find(x => x.key === key) || {}).anzahl;
  assert.equal(k3('sonstige:mkw (kw-index c10–c40 und c10–c22)'), 1);
  assert.equal(k3('sonstige:schwermetalle (as, pb, cd)'), 1);
  assert.equal(k3('sonstige:pak'), 2, 'PAK aus zwei Proben, doppelt notiert zählt einmal');
  assert.equal(k3('sonstige:depv:misch'), 1, 'DepV-Mischprobe bleibt eigene Kategorie, PAK der Mischprobe zählt bei PAK');
  assert.equal(K3.length, 4);
}
{ // Kommas im Stoffnamen trennen nicht (Review): 1,2-Dichlorethan, 2,4,6-Trinitrotoluol; „PCB,PAK“ ohne Leerzeichen trennt weiter
  const K4 = AW.kategorien({ sonstigeProben: [
    { matrix: 'Feststoff', notiz: '1,2-Dichlorethan, 2,4,6-Trinitrotoluol', z2: 'Keller' },
    { matrix: 'Feststoff', notiz: 'PCB,PAK', z2: 'Keller' }] });
  assert.deepEqual([...K4.map(x => x.key)].sort().join('|'), ['sonstige:1,2-dichlorethan', 'sonstige:2,4,6-trinitrotoluol', 'sonstige:pak', 'sonstige:pcb'].join('|'));
}
assert.equal(k('sonstige-ohne'), 1);
assert.equal(K.find(x => x.key === 'sonstige-ohne').ohneBezeichnung, 1);
assert.equal(k('brandgeruch'), 5);
assert.deepEqual(plain(AW.kategorien(null)), []);

// Zeiten wie in der Rechnung: 38 Std. SV, 4 Std. Probenehmer, 2850 km, 3 Tage Spesen, 1 Übernachtung 95,33 €, 7 Std. Auswertung
const zeiten = [
  { kuerzel: 'SK', eintraege: [
    { datum: '2026-07-28', art: 'ort', rolle: 'Sachverständiger', stunden: '17', km: '1425', spesen: '1' },
    { datum: '2026-08-21', art: 'ort', rolle: 'Sachverständiger', stunden: '21', km: '1425', spesen: '2', hotelAnzahl: '1', hotelBetrag: '95,33' },
    { datum: '2026-09-10', art: 'buero', rolle: 'Sachverständiger', stunden: '4,5' },
    { datum: '2026-09-11', art: 'buero', rolle: 'Sachverständiger', stunden: '2,5' }] },
  { kuerzel: 'AB', eintraege: [{ datum: '2026-07-28', art: 'ort', rolle: 'Probenehmer', stunden: '4', km: '', spesen: '' }] },
];
const E = AW.STANDARD();
const r = AW.abrechnung({ einstellungen: E, zeiten, kategorien: AW.kategorien({ proben: n(56), chloridProben: n(25) }), berichte: [{ datei: 'Mitteilung', abrechnen: true, seiten: '24' }], fotos: { anzahl: 60 } });
const pos = r.titel.flatMap(t => t.zeilen.map(z => [t.nr, z.nr, AW.fmt(z.menge), z.einheit, z.gesamt == null ? null : AW.fmt(z.gesamt, 2)]));
assert.deepEqual(plain(pos), [
  [1, '1.007', '38', 'Std.', '5.510,00'], [1, '1.006', '4', 'Std.', '340,00'], [1, '1.004', '2.850', 'km', '2.137,50'], [1, '1.005', '3', 'Tage', '84,00'], [1, '1.002', '1', 'psch', '95,33'],
  [2, '2.001', '56', '', '5.320,00'], [2, '2.008', '25', '', '1.250,00'],
  [3, '3.001', '7', 'Std.', '1.015,00'], [3, '3.002', '1', 'psch', null]]);
assert.equal(AW.fmt(r.titel[0].summe, 2), '8.166,83', 'Summe Titel 1 wie in der Rechnung');
assert.equal(AW.fmt(r.titel[1].summe, 2), '6.570,00', 'Summe Titel 2 wie in der Rechnung');
assert.equal(r.titel[2].summe, null, '3.002 ohne Sätze → keine Summe vortäuschen');
assert.equal(r.netto, null);
assert.match(r.titel[0].text, /chemischen Untersuchungen am 28\.07\. und 21\.08\.2026\nZeitaufwand$/);
assert.match(r.hinweise.join(' '), /Sätze für 3\.002/);
assert.equal(r.titel[2].zeilen[1].quelle, '24 Berichtsseiten, 60 Fotos');
assert.equal(r.titel[0].zeilen[4].zusatz, '1 Übernachtung');

// Mit Sätzen: 24 Seiten × 7,50 + 60 Fotos × 0,94 = 236,40 (Beispiel) → Netto
const E2 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '7,50', foto: '0,94', pauschale: '' } }));
const r2 = AW.abrechnung({ einstellungen: E2, zeiten, kategorien: AW.kategorien({ proben: n(56), chloridProben: n(25) }), berichte: [{ datei: 'Mitteilung', abrechnen: true, seiten: '24' }], fotos: { anzahl: 60 } });
assert.equal(AW.fmt(r2.titel[2].zeilen[1].gesamt, 2), '236,40');
assert.equal(AW.fmt(r2.netto, 2), '15.988,23', 'Netto wie in der Rechnung');

// Hinweise: unzugeordnete Proben, zwei Fahrer am selben Tag, Ortstermin ohne Stunden, Bericht ohne Seitenzahl, keine Zahl
const z3 = [{ kuerzel: 'SK', eintraege: [{ datum: '2026-07-28', art: 'ort', rolle: 'Sachverständiger', stunden: '', km: '100' }, { datum: '2026-07-29', art: 'ort', stunden: 'acht' }, { datum: '2026-07-30', art: 'buero', stunden: '2', km: '50' }] },
  { kuerzel: 'AB', eintraege: [{ datum: '2026-07-28', art: 'ort', rolle: 'Probenehmer', stunden: '6', km: '100', hotelAnzahl: '1' }] }];
const r3 = AW.abrechnung({ einstellungen: E, zeiten: z3, kategorien: K, berichte: [{ datei: 'Bericht A', abrechnen: true, seiten: '' }, { datei: 'Bericht B', abrechnen: false }], fotos: { anzahl: 0 } });
const h = r3.hinweise.join('\n');
assert.match(h, /28\.07\.2026: km von SK und AB – zwei Fahrzeuge\?/);
assert.match(h, /SK 28\.07\.2026: Ortstermin ohne Stunden/);
assert.match(h, /SK 29\.07\.2026: Stunden „acht“ ist keine Zahl/);
assert.match(h, /SK 30\.07\.2026: km\/Spesen\/Übernachtung bei „Auswertung \/ Bericht“/);
assert.match(h, /AB 28\.07\.2026: Übernachtung ohne Betrag/);
assert.match(h, /Bericht „Bericht A“: Seitenzahl noch nicht bestätigt/);
assert.doesNotMatch(h, /Bericht B/);
assert.match(h, /Asbest – Materialproben: 4 Proben keiner Position zugeordnet/);
assert.match(h, /DepV-Mischprobe – DepV: 2 Proben keiner Position/);
assert.doesNotMatch(h, /Brandgeruch/, 'Brandgeruch ist standardmäßig „nicht abrechnen“');
const r4 = AW.abrechnung({ einstellungen: E, zeiten: [{ kuerzel: 'AB', eintraege: [{ datum: '2026-09-01', art: 'buero', rolle: 'Probenehmer', stunden: '1' }] }], kategorien: [], berichte: [] });
assert.match(r4.hinweise.join(' '), /„Probenehmer“ \(Titel 3\) hat keine Positionsnummer/);
assert.match(r4.hinweise.join(' '), /Kein Bericht zur Abrechnung ausgewählt/);
// Zuordnung mehrerer Kategorien auf eine Position addiert (PAK Wisch + Material → 2.001)
const r5 = AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: AW.kategorien({ proben: [...n(3), ...n(2, { matrix: 'Bauschutt' })] }), berichte: [] });
assert.equal(r5.titel[0].zeilen[0].menge, 5);
assert.match(r5.titel[0].zeilen[0].quelle, /3 PAK – Wischproben, 2 PAK – Material \(Bauschutt\)/);

// Einstellungen: gespeicherte bleiben, neue feste Positionen kommen dazu
const alt = { positionen: [{ key: 'sv1', titel: 1, nr: '9.999', text: 'SV', einheit: 'h', preis: '1' }, { key: 'lab-asbest', titel: 2, nr: '2.010', text: 'Asbest', einheit: '', preis: '' }], zuordnung: { 'asbest-material': 'lab-asbest' }, saetze: { seite: '2' } };
const e = AW.einstellungen(alt);
assert.equal(e.positionen.find(p => p.key === 'sv1').nr, '9.999');
assert.ok(e.positionen.find(p => p.key === 'neben'), 'fehlende feste Position ergänzt');
assert.equal(e.zuordnung['asbest-material'], 'lab-asbest');
assert.equal(e.saetze.seite, '2'); assert.equal(e.saetze.foto, '');

// Termintext
assert.equal(AW.terminText(['2026-08-21', '2026-07-28', '2026-07-28']), 'am 28.07. und 21.08.2026');
assert.equal(AW.terminText(['2026-07-28']), 'am 28.07.2026');
assert.equal(AW.terminText(['2025-12-30', '2026-01-02', '2026-01-05']), 'am 30.12.2025, 02.01.2026 und 05.01.2026');
assert.equal(AW.terminText([]), '');

// Seiten: Word-Angabe und PDF
assert.deepEqual(plain(AW.appXml('<Properties><Pages>1</Pages><Words>2412</Words></Properties>')), { seiten: 1, woerter: 2412 });
assert.equal(AW.wordSeitenPlausibel({ seiten: 1, woerter: 2412 }), false, 'echter Bericht: Word meldet 1 Seite bei 2412 Wörtern');
assert.equal(AW.wordSeitenPlausibel({ seiten: 9, woerter: 2412 }), true);
assert.equal(AW.wordSeitenPlausibel(AW.appXml(null)), false);
const pdf = '%PDF-1.7\n1 0 obj<</Type /Pages /Count 3 /Kids[2 0 R 3 0 R 4 0 R]>>endobj 2 0 obj<</Type /Page>>endobj 3 0 obj<</Type/Page/Parent 1 0 R>>endobj 4 0 obj<< /Type /Page >>endobj';
assert.equal(AW.pdfSeiten(pdf), 3);
assert.equal(AW.pdfSeiten('%PDF-1.7 nur Objektströme'), null);
assert.equal(AW.pdfSeiten('kein pdf'), null);

// Ausgabe: TSV zum Einfügen, CSV für Excel, Dateinamen
const tsv = AW.tsv(r2);
assert.match(tsv, /^Position\tText\tMenge\tEinheit\r\n/);
assert.match(tsv, /\r\n1\.004\tFahrkosten\t2\.850\tkm\r\n/);
assert.match(tsv, /Titel 2\tUntersuchung der am Schadenort/);
const csv = AW.csv(r2, [['Projekt', '26.0389 Riedelsbach; Neureichenau']]);
assert.ok(csv.startsWith('\ufeffProjekt;"26.0389 Riedelsbach; Neureichenau"\r\n'), 'BOM für Excel, Kopf je Zelle maskiert');
assert.match(csv, /3;3\.002;Schreib-, Versand- und Nebenkosten, Fotos etc\.;1;psch;236,40;236,40;24 Berichtsseiten, 60 Fotos/);
assert.equal(AW.dateiname('26.0389', 'Aufwand', '2026-09-16', 'json', []), '26-0389_Aufwand_2026-09-16.json');
assert.equal(AW.dateiname('26.0389', 'Aufwand', '2026-09-16', 'json', ['26-0389_Aufwand_2026-09-16.JSON']), '26-0389_Aufwand_2026-09-16_2.json');
assert.equal(AW.zahl('7,5'), 7.5); assert.equal(AW.zahl(''), 0); assert.ok(Number.isNaN(AW.zahl('1.000,5')));
// Tausenderpunkt: mehrdeutig → keine Zahl (Hinweis), nicht still 1,25
assert.ok(Number.isNaN(AW.zahl('1.250'))); assert.ok(Number.isNaN(AW.zahl('12.500'))); assert.equal(AW.zahl('1.5'), 1.5); assert.equal(AW.zahl('0,75'), 0.75); assert.equal(AW.zahl('1250'), 1250);
// Preis und Satz, die keine Zahl sind: Hinweis, kein stiller Teilbetrag
{
  const E4 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '7,50', foto: '1.250', pauschale: '' } }));
  E4.positionen.find(x => x.key === 'sv1').preis = '1.450,00';
  const r4 = AW.abrechnung({ einstellungen: E4, zeiten, kategorien: AW.kategorien({ proben: n(1) }), berichte: [{ datei: 'Mitteilung', abrechnen: true, seiten: '24' }], fotos: { anzahl: 60 } });
  const h4 = r4.hinweise.join('\n');
  assert.match(h4, /Preis für „Sachverständiger“ \(Titel 1\) „1\.450,00“ ist keine Zahl/);
  assert.match(h4, /Satz „€ je Foto“ ist keine Zahl/);
  assert.doesNotMatch(h4, /Sätze für 3\.002 .* fehlen/);
  const neben = r4.titel.find(x => x.nr === 3).zeilen.find(x => x.key === 'neben');
  assert.equal(neben.gesamt, null, '3.002 ohne Betrag statt nur mit dem gültigen Teil');
  assert.equal(r4.netto, null);
}
assert.equal(AW.kuerzelOk('SK'), true); assert.equal(AW.kuerzelOk('S K'), false); assert.equal(AW.kuerzelOk('../x'), false);

// ---------- 1.3.2: Rechnen und Zählen ----------
// Cent kaufmännisch gerundet (bisher 0,3 km × 0,75 € = 0,22 statt 0,23; 0,29 Std. × 45,50 € = 13,19 statt 13,20)
assert.equal(AW.geld(0.3 * 0.75), 0.23); assert.equal(AW.geld(0.29 * 45.5), 13.2); assert.equal(AW.geld(1.005), 1.01); assert.equal(AW.geld(0.1 + 0.2), 0.3);
for (let m = 1; m <= 4000; m++) for (const p of [8500, 14500, 75, 2800, 4550, 1234, 99]){
  const soll = Math.floor((m * p + 50) / 100) / 100;
  const E9 = AW.STANDARD(); E9.positionen.find(x => x.key === 'sv1').preis = String(p / 100).replace('.', ',');
  if (m % 97) continue;   // Stichproben über die Abrechnung, vollständig über geld()
  const r9 = AW.abrechnung({ einstellungen: E9, zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-01-01', art: 'ort', stunden: String(m / 100).replace('.', ',') }] }], kategorien: [], berichte: [] });
  assert.equal(r9.titel[0].zeilen[0].gesamt, soll, `${m / 100} × ${p / 100}`);
}
for (let m = 1; m <= 4000; m++) for (const p of [8500, 14500, 75, 2800, 4550, 1234, 99]) assert.equal(AW.geld((m / 100) * (p / 100)), Math.floor((m * p + 50) / 100) / 100);
{ // Menge wie kopiert (2 Stellen) – Vorschaubetrag rechnet mit derselben Menge wie das Rechnungsprogramm
  const r = AW.abrechnung({ einstellungen: AW.STANDARD(), zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-01-01', art: 'ort', stunden: '7,333' }] }], kategorien: [], berichte: [] });
  assert.equal(r.titel[0].zeilen[0].menge, 7.33); assert.equal(r.titel[0].zeilen[0].gesamt, 1062.85);
}
{ // Summen auf Cent, keine Gleitkommareste im gespeicherten Stand
  const E8 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '7,50', foto: '0,94', pauschale: '' } }));
  const r = AW.abrechnung({ einstellungen: E8, zeiten, kategorien: AW.kategorien({ proben: n(56), chloridProben: n(25) }), berichte: [{ datei: 'Mitteilung', abrechnen: true, seiten: '24' }], fotos: { anzahl: 60 } });
  assert.equal(r.netto, 15988.23); assert.equal(r.titel[0].summe, 8166.83);
}
// PDF nachträglich gespeichert (inkrementell): dieselben Seiten stehen doppelt in der Datei – bisher 6 statt 3
{
  const basis = '%PDF-1.7\n1 0 obj<</Type /Catalog /Pages 2 0 R>>endobj\n2 0 obj<</Type /Pages /Count 3 /Kids[3 0 R 4 0 R 5 0 R]>>endobj\n3 0 obj<</Type /Page /Parent 2 0 R>>endobj\n4 0 obj<</Type /Page /Parent 2 0 R>>endobj\n5 0 obj<</Type /Page /Parent 2 0 R>>endobj\ntrailer<</Root 1 0 R /Size 6>>\n%%EOF\n';
  const nachtrag = '3 0 obj<</Type /Page /Parent 2 0 R /Annots[]>>endobj\n4 0 obj<</Type /Page /Parent 2 0 R /Annots[]>>endobj\n5 0 obj<</Type /Page /Parent 2 0 R /Annots[]>>endobj\ntrailer<</Root 1 0 R /Prev 9 /Size 6>>\n%%EOF\n';
  assert.equal(AW.pdfSeiten(basis), 3);
  assert.equal(AW.pdfSeiten(basis + nachtrag), 3, 'Seiten nach Nachtrag nicht doppelt');
  const geloescht = '2 0 obj<</Type /Pages /Count 2 /Kids[3 0 R 4 0 R]>>endobj\ntrailer<</Root 1 0 R /Prev 9 /Size 6>>\n%%EOF\n';
  assert.equal(AW.pdfSeiten(basis + geloescht), 2, 'Seite im Nachtrag gelöscht: Seitenbaum zählt');
  assert.equal(AW.pdfSeiten('%PDF-1.7\n2 0 obj<</Type /Page>>endobj 2 0 obj<</Type /Page /Rotate 90>>endobj 3 0 obj<</Type /Page>>endobj'), 2, 'ohne Katalog: je Objekt nur die letzte Fassung');
}
// Bohrkerne aus dem LabelKit-Assistenten haben die Bezeichnung in bkBez – kein falscher Hinweis „ohne Bezeichnung“
{
  const K2 = AW.kategorien({ sonstigeProben: [{ matrix: 'Bohrkern', notiz: 'PAK', z2: '', z3: '', bkBez: 'BK 1', bkSegment: 1 }, { matrix: 'Bohrkern', notiz: 'PAK', z2: '', z3: '', bkBez: '' }] });
  assert.equal(K2[0].anzahl, 2); assert.equal(K2[0].ohneBezeichnung, 1);
}
// Unlesbare Zeiten-Datei eines Kollegen: Hinweis statt still fehlender Stunden
{
  const r = AW.abrechnung({ einstellungen: E, zeiten: [{ kuerzel: 'AB', datei: 'Aufwand_AB.json', eintraege: [], defekt: true }, ...zeiten.slice(0, 1)], kategorien: [], berichte: [] });
  assert.match(r.hinweise.join('\n'), /„Aufwand_AB\.json“ ist nicht lesbar – die Zeiten von AB fehlen/);
}
// Lesefehler der Quellen stehen in der Abrechnung (und damit im gespeicherten Stand)
assert.match(AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: [], berichte: [], hinweise: ['LabelKit-Datei „x“ ist nicht lesbar – Titel 2 (Labor) fehlt.'] }).hinweise[0], /LabelKit-Datei/);
// Betrag Übernachtung ohne Anzahl
assert.match(AW.abrechnung({ einstellungen: E, zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-07-28', art: 'ort', stunden: '8', hotelBetrag: '95,33' }] }], kategorien: [], berichte: [] }).hinweise.join('\n'), /Betrag Übernachtung ohne Anzahl/);
// 3.002: fehlender Satz für vorhandene Seiten/Fotos → kein Teilbetrag (bisher: nur Fotos berechnet, Seiten still 0 €)
{
  const E5 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '', foto: '0,94', pauschale: '' } }));
  const r = AW.abrechnung({ einstellungen: E5, zeiten: [], kategorien: [], berichte: [{ datei: 'M', abrechnen: true, seiten: '24' }], fotos: { anzahl: 60 } });
  const z = r.titel.find(x => x.nr === 3).zeilen.find(x => x.key === 'neben');
  assert.equal(z.gesamt, null); assert.match(r.hinweise.join('\n'), /Satz € je Berichtsseite \(24 Seiten\) fehlt/);
  const E6 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '0', foto: '0,94', pauschale: '' } }));
  const r6 = AW.abrechnung({ einstellungen: E6, zeiten: [], kategorien: [], berichte: [{ datei: 'M', abrechnen: true, seiten: '24' }], fotos: { anzahl: 60 } });
  assert.equal(r6.titel.find(x => x.nr === 3).zeilen.find(x => x.key === 'neben').gesamt, 56.4, '„0“ eingetragen = Seiten kosten nichts');
  // alle Sätze „0“ (wie der Hinweis empfiehlt): 0,00 € ist ein Betrag – Titel 3 und Netto bleiben sichtbar (bisher: 0 → „kein Betrag“)
  const E0 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '0', foto: '0', pauschale: '' } }));
  const r0 = AW.abrechnung({ einstellungen: E0, zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-10-01', art: 'ort', rolle: 'Sachverständiger', stunden: '2' }] }], kategorien: [], berichte: [{ datei: 'B', abrechnen: true, seiten: '10' }], fotos: { anzahl: 5 } });
  const t3 = r0.titel.find(x => x.nr === 3), z0 = t3.zeilen.find(x => x.key === 'neben');
  assert.equal(z0.preis, 0); assert.equal(z0.gesamt, 0); assert.equal(t3.summe, 0);
  assert.equal(r0.netto, 290, 'Netto = 2 Std. × 145,00 € + 3.002 mit 0,00 €');
  assert.match(AW.csv(r0), /3\.002;[^\n]*;0,00;0,00;/);
  // Übernachtung ohne Betrag bleibt ohne Betrag (kein vorgetäuschtes 0,00 €)
  const rh = AW.abrechnung({ einstellungen: E0, zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-10-01', art: 'ort', stunden: '2', hotelAnzahl: '1' }] }], kategorien: [], berichte: [] });
  assert.equal(rh.titel[0].zeilen.find(x => x.key === 'hotel').gesamt, null); assert.equal(rh.netto, null);
}
// 3.002: Bericht ohne bestätigte Seitenzahl → kein Betrag (bisher: Betrag nur aus den übrigen Seiten, sah vollständig aus)
{
  const E7 = AW.einstellungen(Object.assign(AW.STANDARD(), { saetze: { seite: '7,50', foto: '0,94', pauschale: '' } }));
  const r = AW.abrechnung({ einstellungen: E7, zeiten: [], kategorien: [], berichte: [{ datei: 'A', abrechnen: true, seiten: '24' }, { datei: 'B', abrechnen: true, seiten: '' }], fotos: { anzahl: 60 } });
  const z = r.titel.find(x => x.nr === 3).zeilen.find(x => x.key === 'neben');
  assert.equal(z.gesamt, null); assert.match(z.quelle, /24 Berichtsseiten \(1 Bericht ohne Seitenzahl\), 60 Fotos/);
  const r2b = AW.abrechnung({ einstellungen: E7, zeiten: [], kategorien: [], berichte: [{ datei: 'A', abrechnen: true, seiten: '12,5' }], fotos: { anzahl: 0 } });
  assert.match(r2b.hinweise.join('\n'), /Seitenzahl „12,5“ ist keine ganze Zahl/);
  // ohne Sätze: fester Preis der Position bleibt als Vorschau möglich
  const E8 = AW.STANDARD(); E8.positionen.find(x => x.key === 'neben').preis = '45,00';
  const r8 = AW.abrechnung({ einstellungen: E8, zeiten: [], kategorien: [], berichte: [{ datei: 'A', abrechnen: true, seiten: '24' }], fotos: { anzahl: 0 } });
  assert.equal(r8.titel[0].zeilen[0].gesamt, 45); assert.doesNotMatch(r8.hinweise.join('\n'), /Sätze für 3\.002/);
}
// Angekreuzter Bericht, dessen Datei fehlt (umbenannt): Hinweis statt still weniger Seiten
{
  const r = AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: [], berichte: [{ datei: 'Bericht_neu', abrechnen: false }, { datei: 'Bericht_alt', abrechnen: true, seiten: '24', fehlt: true }], fotos: { anzahl: 0 } });
  assert.match(r.hinweise.join('\n'), /„Bericht_alt“ ist zur Abrechnung angekreuzt, liegt aber nicht mehr in „Mitteilungen“/);
  assert.equal(r.seiten, 0);
}
// Fotos-Hinweise (Unterordner, unlesbare FotoKit-Datei) und PN 98 ohne Laborproben
assert.match(AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: [], berichte: [], fotos: { anzahl: 3, hinweise: ['Im Ordner „Fotos“ liegen Bilder in Unterordnern'] } }).hinweise.join('\n'), /Unterordnern/);
assert.match(AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: [], berichte: [], labelkit: { pn98: 2, sonstige: 0 } }).hinweise.join('\n'), /2 PN-98-Protokolle, aber keine Proben unter „Sonstige“/);
assert.doesNotMatch(AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: [], berichte: [], labelkit: { pn98: 2, sonstige: 2 } }).hinweise.join('\n'), /PN-98/);
// Was als Foto zählt
assert.equal(AW.fotoDatei('IMG_4821.JPG'), true); assert.equal(AW.fotoDatei('26-0142_Küche.heic'), true);
assert.equal(AW.fotoDatei('._IMG_4821.jpg'), false, 'Mac-Begleitdatei'); assert.equal(AW.fotoDatei('umb-tmp_IMG_1.jpg'), false, 'FotoKit-Zwischendatei');
assert.equal(AW.fotoDatei('_Bildumbenenner.json'), false); assert.equal(AW.fotoDatei('Bilddoku.pdf'), false);

console.log('BelegKit Logik: alle Prüfungen bestanden');

// Bohrkerne (LabelKit 4.35+): Rückstellproben sind keine Analyse; PN 98 ohne verknüpfte Laborprobe gibt einen Hinweis
{
  const seg = (s, x) => Object.assign({ matrix: 'Bohrkern', bkBez: 'EG-WZ-B-7', bkStatus: s, notiz: s === 'R' ? 'Rückstellprobe – nicht analysieren' : 'MKW (KW-Index C10–C40 und C10–C22)' }, x);
  const daten = { sonstigeProben: [seg('A'), seg('A'), seg('R'), { matrix: 'Feststoff', notiz: 'PAK', pn98Quelle: 'p1' }], pn98Proben: [{ id: 'p1' }, { id: 'p2' }] };
  const K = AW.kategorien(daten);
  assert.equal(K.reduce((a, k) => a + k.anzahl, 0), 3, 'Rückstellprobe nicht gezählt');
  assert.ok(!K.some(k => /rückstellprobe/i.test(k.key)));
  const info = AW.labelkitInfo(daten);
  assert.deepEqual(plain(info), { pn98: 2, sonstige: 4, pn98OhneProbe: 1, rueckstell: 1, inMischprobe: 0, storniert: [] });
  const h = AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: [], berichte: [], labelkit: info }).hinweise.join('\n');
  assert.match(h, /1 Bohrkern-Rückstellprobe .*nicht als Analyse gezählt/);
  assert.match(h, /1 von 2 PN-98-Protokollen ohne verknüpfte Laborprobe/);
  assert.deepEqual(plain(AW.labelkitInfo(null)), { pn98: 0, sonstige: 0, pn98OhneProbe: 0, rueckstell: 0, inMischprobe: 0, storniert: [] });
}
console.log('OK Bohrkerne/PN 98');

// Audit Lauf 2, B1: in LabelKit stornierte Proben (storniert = {am, kuerzel, grund}) werden nie abgerechnet – Hinweis nennt sie
{
  const st = { am: '2026-11-18T10:00:00Z', kuerzel: 'SK', grund: 'doppelt' };
  const daten = { projekt: { nr: '99.9001' },
    proben: [{ _nr: 1, matrix: 'Wischprobe', z2: 'EG Küche' }, { _nr: 2, matrix: 'Wischprobe', z2: 'EG Flur', storniert: st }, { _nr: 3, matrix: 'Wischprobe', z2: 'OG Bad' }],
    chloridProben: [{ _nr: 4, chloridNr: 4, matrix: 'Wischprobe', z2: 'EG Küche', loeschpulverparameter: true }, { _nr: 5, chloridNr: 5, matrix: 'Wischprobe', z2: 'EG Flur', storniert: st, loeschpulverparameter: true }],
    asbestProben: [{ _nr: 6, matrix: 'Putz', z2: 'KG', storniert: st }],
    sonstigeProben: [{ _nr: 8, matrix: 'Feststoff', notiz: 'PCB', z2: 'Keller', storniert: st }, { _nr: 7, matrix: 'Bohrkern', bkStatus: 'R', bkBez: 'B-1', storniert: st }],
    brandgeruchProben: [{ z2: 'Sofa' }, { z2: 'Vorhang', storniert: st }] };
  const K = AW.kategorien(daten), k = key => (K.find(x => x.key === key) || {}).anzahl;
  assert.equal(k('pak-wisch'), 2, 'P2 storniert – nicht gezählt');
  assert.equal(k('chlorid-wisch'), 1, 'P5 storniert – nicht gezählt');
  assert.equal(k('chlorid-loeschpulver'), 1, 'auch der Zusatzparameter der stornierten Probe entfällt');
  assert.equal(k('asbest-material'), undefined, 'einzige Asbestprobe storniert – keine Kategorie');
  assert.equal(k('sonstige:pcb'), undefined);
  assert.equal(k('brandgeruch'), 1);
  const info = AW.labelkitInfo(daten);
  assert.deepEqual(plain(info.storniert), [{ nr: 'P2', liste: 'PAK' }, { nr: 'P5', liste: 'Chlorid' }, { nr: 'P6', liste: 'Asbest' }, { nr: 'P7', liste: 'Sonstige' }, { nr: 'P8', liste: 'Sonstige' }, { nr: '', liste: 'Brandgeruch' }]);
  assert.equal(info.rueckstell, 0, 'stornierte Rückstellprobe nicht doppelt im Hinweis');
  const a = AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: K, berichte: [], labelkit: info });
  const t2 = a.titel.find(x => x.nr === 2);
  assert.deepEqual(plain(t2.zeilen.map(z => [z.nr, z.menge])), [['2.001', 2], ['2.008', 1]]);
  assert.ok(a.hinweise.includes('LabelKit: 6 stornierte Proben nicht abgerechnet (P2 PAK, P5 Chlorid, P6 Asbest, P7 Sonstige, P8 Sonstige, Brandgeruch). Wurde eine davon doch analysiert und soll berechnet werden: in LabelKit das Storno aufheben.'));
  // ohne Storno: kein Hinweis, Mengen wie bisher
  const ohne = AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: AW.kategorien({ proben: [{ _nr: 1, matrix: 'Wischprobe', z2: 'A' }] }), berichte: [], labelkit: AW.labelkitInfo({ proben: [{ _nr: 1 }] }) });
  assert.ok(!ohne.hinweise.some(h => /storniert/.test(h)));
}
console.log('OK stornierte Proben (B1)');

// Audit Lauf 2, B8: „+ Ortstermin“ – Datum des Ortstermins aus der Projektzentrale, solange es dafür keine eigene Ortstermin-Zeile gibt
{
  const H = '2026-11-20';
  assert.equal(AW.ortsterminDatum('2026-11-18', [], H), '2026-11-18');
  assert.equal(AW.ortsterminDatum('2026-11-18', [{ art: 'buero', datum: '2026-11-18' }], H), '2026-11-18', 'Auswertung am selben Tag zählt nicht');
  assert.equal(AW.ortsterminDatum('2026-11-18', [{ art: 'ort', datum: '2026-11-18' }], H), H, 'schon erfasst → heute');
  assert.equal(AW.ortsterminDatum('', [], H), H);
  assert.equal(AW.ortsterminDatum(undefined, [], H), H);
  assert.equal(AW.ortsterminDatum('18.11.2026', [], H), H, 'kein JJJJ-MM-TT');
  assert.equal(AW.ortsterminDatum('2026-02-30', [], H), H, 'ungültiges Datum');
}
console.log('OK Ortstermin-Datum (B8)');

// Audit Lauf 2, B1 Teil 2 (BelegKit 1.17.1): stornierte Proben mit Laborergebnis laut ResultKit (_Ergebnisse.json, storniertMitWert) hervorheben
{
  const st = { am: '2026-11-18T10:00:00Z', kuerzel: 'SK', grund: 'doppelt' };
  const daten = { proben: [{ _nr: 1, matrix: 'Wischprobe', z2: 'A' }, { _nr: 2, matrix: 'Wischprobe', z2: 'B', storniert: st }], chloridProben: [{ _nr: 5, chloridNr: 5, matrix: 'Wischprobe', z2: 'C', storniert: st }] };
  const K = AW.kategorien(daten), info = AW.labelkitInfo(daten), erg = o => Object.assign({ format: 'spektron-ergebnisse', version: 1, projekt: '99.9001', uebernommen: '2026-11-19T08:00:00.000Z', berichte: [] }, o);
  const hin = e => [...AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: K, berichte: [], labelkit: info, ergebnisse: e }).hinweise].filter(h => /storniert/.test(h));
  // Feld da, P5 mit Wert → eigener Hinweis zuerst, Storno-Hinweis ohne den allgemeinen Satz
  assert.deepEqual(hin(AW.ergebnisInfo(erg({ storniertMitWert: ['P5'] }), '99.9001')), [
    'LabelKit/ResultKit: P5 Chlorid ist in LabelKit storniert, hat aber laut ResultKit (übernommen am 19.11.2026) ein Laborergebnis – soll sie berechnet werden, in LabelKit das Storno aufheben.',
    'LabelKit: 2 stornierte Proben nicht abgerechnet (P2 PAK, P5 Chlorid).']);
  // zwei mit Wert: Mehrzahl
  assert.match(hin(AW.ergebnisInfo(erg({ storniertMitWert: ['P2', 'p5'] }), '99.9001'))[0], /^LabelKit\/ResultKit: P2 PAK, P5 Chlorid sind in LabelKit storniert, haben aber laut ResultKit \(übernommen am 19\.11\.2026\) ein Laborergebnis – sollen sie berechnet werden/);
  // Feld da, leer → keine davon mit Wert
  assert.deepEqual(hin(AW.ergebnisInfo(erg({ storniertMitWert: [] }), '99.9001')), ['LabelKit: 2 stornierte Proben nicht abgerechnet (P2 PAK, P5 Chlorid). Laut ResultKit (übernommen am 19.11.2026) hat keine davon ein Laborergebnis.']);
  // Wert für eine Probe, deren Storno inzwischen aufgehoben ist: zählt nicht als storniert mit Wert
  assert.equal(hin(AW.ergebnisInfo(erg({ storniertMitWert: ['P1'] }), '99.9001')).length, 1);
  // Feld fehlt (Übernahme vor ResultKit 2.6) → unbekannt, mit Satz zu „Erneut übernehmen“
  assert.deepEqual(hin(AW.ergebnisInfo(erg({}), '99.9001')), ['LabelKit: 2 stornierte Proben nicht abgerechnet (P2 PAK, P5 Chlorid). Wurde eine davon doch analysiert und soll berechnet werden: in LabelKit das Storno aufheben. Ob eine davon ein Laborergebnis hat, zeigt ResultKit nach „Erneut übernehmen“.']);
  // keine Übernahme, fremdes Projekt, falsches Format → wie 1.17.0
  const wie1170 = ['LabelKit: 2 stornierte Proben nicht abgerechnet (P2 PAK, P5 Chlorid). Wurde eine davon doch analysiert und soll berechnet werden: in LabelKit das Storno aufheben.'];
  assert.deepEqual(hin(null), wie1170);
  assert.equal(AW.ergebnisInfo(erg({ projekt: '25.0100', storniertMitWert: ['P5'] }), '99.9001'), null, 'Übernahme eines anderen Projekts');
  assert.deepEqual(hin(AW.ergebnisInfo(erg({ projekt: '25.0100', storniertMitWert: ['P5'] }), '99.9001')), wie1170);
  assert.equal(AW.ergebnisInfo({ format: 'x', version: 1 }, '99.9001'), null);
  assert.equal(AW.ergebnisInfo(erg({ version: 2 }), '99.9001'), null, 'neuere Fassung: nicht deuten');
  assert.equal(AW.ergebnisInfo([], '99.9001'), null);
  // Mengen unverändert: das Feld ändert nichts an Titel 2
  const t2 = e => plain(AW.abrechnung({ einstellungen: E, zeiten: [], kategorien: K, berichte: [], labelkit: info, ergebnisse: e }).titel.find(x => x.nr === 2).zeilen.map(z => [z.nr, z.menge]));
  assert.deepEqual(t2(AW.ergebnisInfo(erg({ storniertMitWert: ['P5'] }), '99.9001')), t2(null));
}
{ // 1.18.2: Asbest-Mischprobe (LabelKit mischAus) = eine Analyse, ihre Einzelproben werden zurückgestellt; Kontaktprobe ist keine Materialprobe
  const P = (id, o) => Object.assign({ id, _nr: id, z2: 'Raum ' + id, matrix: 'Putze / Spachtelmassen' }, o), misch = P(9, { mischAus: [1, 2, 3] });
  const liste = [P(1), P(2), P(3), P(4), P(5, { matrix: 'Kontaktprobe' }), misch], anz = (l, key) => (AW.kategorien({ asbestProben: l }).find(x => x.key === key) || {}).anzahl;
  assert.equal(anz(liste, 'asbest-material'), 2, 'Mischprobe + Probe 4, nicht die Einzelproben 1–3');
  assert.equal(AW.kategorien({ asbestProben: liste }).find(x => x.key === 'asbest-sonstige').label, 'Asbest – Kontaktprobe');
  assert.equal(AW.labelkitInfo({ asbestProben: liste }).inMischprobe, 3);
  const aufgeloest = [...liste.slice(0, 5), Object.assign({}, misch, { storniert: { am: '2026-12-01' } })];
  assert.equal(anz(aufgeloest, 'asbest-material'), 4, 'Mischprobe storniert: Einzelproben zählen wieder');
  assert.equal(AW.labelkitInfo({ asbestProben: aufgeloest }).inMischprobe, 0);
  assert.equal(anz([P(1, { storniert: true }), P(2), misch], 'asbest-material'), 1);
  assert.equal(AW.labelkitInfo({ asbestProben: [P(1, { storniert: true }), P(2), misch] }).inMischprobe, 1, 'stornierte Einzelprobe steht schon im Storno-Hinweis');
  const h = AW.abrechnung({ einstellungen: AW.STANDARD(), zeiten: [], kategorien: [], labelkit: AW.labelkitInfo({ asbestProben: liste }) }).hinweise;
  assert.ok(h.some(x => /^LabelKit: 3 Asbest-Einzelproben nicht einzeln gezählt/.test(x)));
  // Bezeichnung nennt alle Materialien, nicht nur das der ersten Probe
  assert.equal(AW.kategorien({ proben: [{ matrix: 'Putz' }, { matrix: 'Estrich' }, { matrix: 'Putz' }] })[0].label, 'PAK – Material (Putz, Estrich)');
}
{ // 1.18.2: zweistelliges Jahr im Datumsfeld („26“ → 0026) wird gemeldet
  const h = d => AW.zeiten([{ kuerzel: 'AB', eintraege: [{ datum: d, art: 'ort', stunden: '2' }] }]).hinweise.join('|');
  assert.equal(h('0026-12-10'), 'AB: Datum „10.12.0026“ prüfen – das Jahr bitte vierstellig eintragen.');
  assert.equal(h('2026-12-10'), ''); assert.equal(h(''), 'AB: Eintrag ohne Datum.');
}
{ // 1.19.0: Angaben, die nicht zählen – Notiz am Feld und Anzahl
  for (const [f, w, n] of [['stunden', '7:30', 'bitte 7,5'], ['stunden', '7:20 h', 'bitte 7,33'], ['km', '184 km', 'nur die Zahl'], ['stunden', '7,5 h', 'nur die Zahl'], ['km', '7:30', 'bitte eine Zahl'], ['km', '1.250', 'bitte ohne Punkt'],
    ['hotelBetrag', '1.250,00', 'bitte ohne Punkt'], ['stunden', 'acht', 'bitte eine Zahl'], ['km', '-5', 'ohne Minus'], ['stunden', '7,5', ''], ['stunden', '7.5', ''], ['km', '', ''], ['km', undefined, '']]) assert.equal(AW.feldNote(f, w), n, `${f} „${w}“`);
  assert.equal(AW.nichtGezaehlt([{ stunden: '7:30', km: '184 km' }, { stunden: '8', rolleOffen: true }, { stunden: '', rolleOffen: true }, { stunden: '3' }]), 3);
  assert.equal(AW.nichtGezaehlt(undefined), 0);
}
{ // 1.19.0: Rolle nicht gewählt → Stunden zählen nicht, km schon; alte Einträge ohne „rolle“ zählen wie bisher als Sachverständiger
  const r = AW.zeiten([{ kuerzel: 'NEU', eintraege: [{ datum: '2026-12-08', art: 'ort', rolleOffen: true, stunden: '8', km: '20' }, { datum: '2026-12-09', art: 'ort', stunden: '2' }, { datum: '2026-12-10', art: 'ort', rolle: 'Probenehmer', rolleOffen: true, stunden: '3' }, { datum: '2026-12-11', art: 'buero', rolle: 'Sachverständiger', stunden: '' }] }]);
  assert.deepEqual([r.sum.sv1, r.sum.pn1, r.sum.km], [2, 3, 20]);
  assert.match(r.hinweise.join('\n'), /NEU 08\.12\.2026: Rolle fehlt – 8 Stunden nicht mitgezählt/);
  assert.match(r.hinweise.join('\n'), /NEU 11\.12\.2026: „Auswertung \/ Bericht“ ohne Stunden/);
}
{ // 1.19.0: Seitenzahl ≠ PDF, nicht abgerechnete Proben, Unterschiede zum gespeicherten Stand
  const klar = x => JSON.parse(JSON.stringify(x)), R = (b, x = {}) => klar(AW.abrechnung(Object.assign({ einstellungen: Object.assign({}, E, { zuordnung: { 'asbest-material': '-' } }), zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-12-08', art: 'ort', rolle: 'Sachverständiger', stunden: '5', km: '100' }, { datum: '2026-12-09', art: 'buero', rolle: 'Sachverständiger', stunden: '6,5' }] }],
    kategorien: [{ key: 'asbest-material', label: 'Asbest – Materialproben', anzahl: 4 }], berichte: [Object.assign({ datei: 'B', abrechnen: true }, b)], fotos: { anzahl: 5 } }, x)));
  const a = R({ seiten: '14', pdf: 18 });
  assert.deepEqual(a.seitenFragen, [{ datei: 'B', text: 'Bericht „B“: Eingetragen sind 14 Seiten, die PDF hat 18.', seiten: 14, pdf: 18 }]);
  assert.ok(a.hinweise.includes(a.seitenFragen[0].text)); assert.equal(a.seiten, 14, 'gerechnet wird mit der eingetragenen Zahl');
  assert.deepEqual(a.nichtAbgerechnet, [{ label: 'Asbest – Materialproben', anzahl: 4 }]);
  for (const b of [{ seiten: '18', pdf: 18 }, { seiten: '14', pdf: null }, { seiten: '', pdf: 18 }, { seiten: '14', pdf: 18, seitenGeprueft: { seiten: 14, pdf: 18 } }, { seiten: '14', pdf: 18, abrechnen: false }]) assert.deepEqual(R(b).seitenFragen, [], JSON.stringify(b));
  for (const g of [{ seiten: 14, pdf: 17 }, { seiten: 13, pdf: 18 }]) assert.equal(R({ seiten: '14', pdf: 18, seitenGeprueft: g }).seitenFragen.length, 1, 'bestätigt gilt nur für genau dieses Paar');
  const stand = JSON.parse(JSON.stringify({ titel: a.titel, seiten: a.seiten, fotos: a.fotos, ortstermine: a.sum.ortstermine }));
  assert.deepEqual(klar(AW.standUnterschiede(stand, a)), [], 'unverändert');
  assert.deepEqual(klar(AW.standUnterschiede(stand, R({ seiten: '14', pdf: 18, seitenGeprueft: { seiten: 14, pdf: 18 } }))), [], 'nur bestätigt: keine andere Rechnung');
  const nr = k => E.positionen.find(p => p.key === k), n = k => nr(k).nr + ' ' + nr(k).text;
  const b = R({ seiten: '18', pdf: 18 }, { fotos: { anzahl: 7 }, zeiten: [{ kuerzel: 'SK', eintraege: [{ datum: '2026-12-10', art: 'ort', rolle: 'Sachverständiger', stunden: '5' }, { datum: '2026-12-09', art: 'buero', rolle: 'Sachverständiger', stunden: '9,5' }, { datum: '2026-12-10', art: 'ort', rolle: 'Probenehmer', stunden: '3' }] }] });
  assert.deepEqual(klar(AW.standUnterschiede(stand, b)).sort(), ['Ortstermine 08.12.2026 → 10.12.2026', `${n('pn1')} neu: 3 ${nr('pn1').einheit}`, `${n('sv3')} 6,5 → 9,5 ${nr('sv3').einheit}`, `${n('neben')}: Seiten 14 → 18, Fotos 5 → 7`, `${n('km')} entfällt (vorher 100 ${nr('km').einheit})`].sort());
  const teurer = JSON.parse(JSON.stringify(stand)); teurer.titel[0].zeilen[0].preis = 1; teurer.titel[0].zeilen[0].gesamt = 5;
  assert.deepEqual(klar(AW.standUnterschiede(teurer, a)), [], 'Katalogpreis ist nur Vorschau');
}

console.log('OK stornierte Proben mit Laborergebnis (B1, 1.17.1)');
