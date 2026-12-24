/* Загружает немецкие тексты стихотворений из Wikisource (raw wikitext)
   и складывает в data/sources.json — для последующей генерации страниц. */
import { writeFileSync, mkdirSync } from 'node:fs';

const TITLES = [
  // --- Neue Gedichte, Erster Teil (1907) ---
  'Früher Apollo',
  'Liebes-Lied',
  'Buddha (1)',
  'Die Fensterrose',
  'Morgue',
  'Der Panther',
  'Die Gazelle',
  'Sankt Sebastian',
  'Der Schwan',
  'Kindheit (Neue Gedichte)',
  'Die Erblindende',
  'Blaue Hortensie',
  'In einem fremden Park',
  'Der Ölbaum-Garten',
  'Pietà',
  'Der Tod des Dichters',
  'Römische Fontäne',
  'Das Karussell',
  'Spanische Tänzerin',
  'Die Courtisane',
  'Hetären-Gräber',
  'Orpheus. Eurydike. Hermes',
  'Alkestis',
  'Die Rosenschale',
  // --- Der Neuen Gedichte anderer Teil (1908) ---
  'Archaischer Torso Apollos',
  'Archaïscher Torso Apollos',
  'Kretische Artemis',
  'Leda',
  'Der Tod der Geliebten',
  'Jeremia',
  'Samuels Erscheinung vor Saul',
  'Totentanz (Rilke)',
  'Der Alchimist (Rilke)',
  'Adam (Rilke)',
  'Eva',
  'Die Irren',
  'Der Blinde (Rilke)',
  'Schwarze Katze',
  'Römische Campagna',
  'Lied vom Meer',
  'Die Parke',
  'Venezianischer Morgen',
  'Corrida',
  "Don Juans Kindheit",
  'Der Ball',
  'Der Berg',
  'Das Kind',
  'Der Hund',
  'Buddha in der Glorie',
  'Der Apfelgarten',
  'Persisches Heliotrop',
  'Gong',
  'Löwenrudel',
  'Die Rosenschaukel',
  'Quellen',
];

const clean = (s) =>
  s
    .replace(/\{\{Zeile\|\d+\}\}/gi, '')
    .replace(/\{\{LineSize\|[^|}]*\|[^|}]*\|((?:[^{}]|\{[^{}]*\})*)\}\}/gi, '$1')
    .replace(/\{\{An\|([^}]*)\}\}/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/'''/g, '')
    .replace(/''/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#\d+;/g, '')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .trim();

const field = (raw, key) => {
  const m = raw.match(new RegExp('\\|' + key + '=([^\\n]*)', 'i'));
  return m ? clean(m[1]) : '';
};

const out = {};
for (const t of TITLES) {
  const url = 'https://de.wikisource.org/w/index.php?title=' + encodeURIComponent(t) + '&action=raw';
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Rilke-Neue-Gedichte-edition/1.0 (bibliophiles Projekt)' } });
    if (!res.ok) { console.log('HTTP', res.status, t); continue; }
    const raw = await res.text();
    if (!raw.includes('poem') && !raw.includes('#WEITERLEITUNG')) { console.log('no poem block:', t); continue; }
    if (raw.includes('#WEITERLEITUNG') || raw.includes('#REDIRECT')) { console.log('redirect:', t, raw.slice(0, 80)); continue; }
    const blocks = [...raw.matchAll(/<poem[^>]*>([\s\S]*?)<\/poem>/gi)].map((m) => m[1]);
    if (!blocks.length) { console.log('NO <poem>:', t); continue; }
    const text = blocks
      .map((b) =>
        b
          .split(/\n/)
          .filter((line) => !/^\{\{Textdaten|^\{\{ProofRead|^\{\{Seite|^\{\{WS-headerlinks/i.test(line.trim()))
          .join('\n')
      )
      .map(clean)
      .filter(Boolean)
      .join('\n\n');
    out[t] = {
      title: field(raw, 'TITEL') || t,
      subtitel: field(raw, 'SUBTITEL'),
      herkunft: field(raw, 'HERKUNFT'),
      erscheinungsjahr: field(raw, 'ERSCHEINUNGSJAHR'),
      vorheriger: field(raw, 'VORIGER'),
      naechster: field(raw, 'NÄCHSTER'),
      zeilen: text.split('\n').length,
      text,
    };
    console.log('ok', t, '|', out[t].zeilen, 'Zeilen |', out[t].subtitel);
  } catch (e) {
    console.log('ERR', t, e.message);
  }
  await new Promise((r) => setTimeout(r, 260));
}

mkdirSync('data', { recursive: true });
writeFileSync('data/sources.json', JSON.stringify(out, null, 1), 'utf8');
console.log('\ngespeichert:', Object.keys(out).length, 'von', TITLES.length);
