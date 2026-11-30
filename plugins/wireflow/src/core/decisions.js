// Entscheidungen – .wireflow/decisions/*.md, lesbar für Menschen und Claude.
// Kernargument 1: Jede Designentscheidung nennt ihre Signale (Insights, Patterns des
// Design Systems, Regeln). Ohne Signal wird sie ausdrücklich als Annahme festgehalten.
import fs from 'node:fs';
import path from 'node:path';
import { frontmatter, listFiles, writeTracked } from './project.js';
import { slugify } from './screens.js';
import { loadNotes } from './notes.js';

export const DECISIONS_DIR = 'decisions';

const one = s => String(s ?? '').replace(/\s*\n+\s*/g, ' ').trim();
const today = () => {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function loadDecisions(model) {
  return listFiles(path.join(model.wf, DECISIONS_DIR), '.md').map(file => {
    const text = fs.readFileSync(file, 'utf8');
    const fm = frontmatter(text);
    const name = path.basename(file);
    return {
      id: fm.id || null,
      datum: fm.datum || /^(\d{4}-\d{2}-\d{2})/.exec(name)?.[1] || null,
      titel: /^#\s+(.+)$/m.exec(text)?.[1]?.trim() || name,
      status: fm.status || null,
      flow: fm.flow || null,
      knoten: fm.knoten || null,
      gewaehlt: fm.gewaehlt || null,
      file: `${DECISIONS_DIR}/${name}`,
    };
  });
}

// Signale auflösen: Insights, Annahmen, offene Fragen und Patterns des Design Systems.
export function signalIndex(model) {
  const idx = new Map();
  for (const i of model.knowledge.insights || []) idx.set(i.id, { id: i.id, kind: 'insight', text: i.aussage, level: i.wissensstand || '' });
  for (const a of model.knowledge.assumptions || []) idx.set(a.id, { id: a.id, kind: 'annahme', text: a.aussage, level: a.status || '' });
  for (const q of model.knowledge.questions || []) idx.set(q.id, { id: q.id, kind: 'frage', text: q.frage || q.aussage || q.text || q.id, level: q.status || '' });
  for (const p of model.patterns || []) idx.set(`pattern:${p.id}`, { id: `pattern:${p.id}`, kind: 'pattern', text: p.meta.name || p.id, level: p.meta.status || '' });
  return idx;
}

function nextId(model) {
  const all = loadDecisions(model);
  const max = all.reduce((m, d) => Math.max(m, Number(/^E-(\d+)$/.exec(d.id || '')?.[1] || 0)), 0);
  return `E-${Math.max(max, all.length) + 1}`;
}

const KIND = { insight: 'Insight', annahme: 'Annahme', frage: 'Offene Frage', pattern: 'Pattern des Design Systems' };

// rec: { flow, knoten, waehlt (Screen-Ref), titel?, grund, verworfen: [{ ref, label, warum }],
//        signale: [ids], annahme (true = ohne Signal), notizen (true = Team-Notizen übernehmen),
//        wieder, beteiligte: [], status, label }
export function recordDecision(model, rec = {}) {
  const f = model.flows.find(x => x.id === rec.flow);
  if (!f) throw new Error(`Flow ${rec.flow} nicht gefunden`);
  const n = (f.nodes || []).find(x => x.id === rec.knoten);
  if (!n || n.type !== 'screen') throw new Error(`Screen-Knoten ${rec.knoten} nicht gefunden`);
  const options = [{ ref: n.ref, label: n.title || n.id }, ...(n.variants || []).map(v => ({ ref: v.ref, label: v.label || v.ref, mode: v.mode }))];
  const chosen = options.find(o => o.ref === rec.waehlt);
  if (!chosen) throw new Error(`${rec.waehlt} ist weder der Screen noch eine seiner Varianten`);
  const grund = one(rec.grund);
  if (grund.length < 20) throw new Error('Begründung fehlt: mindestens ein Satz (20 Zeichen).');
  const idx = signalIndex(model);
  const ids = [...new Set(rec.signale || [])];
  const unknown = ids.filter(id => !idx.has(id));
  if (unknown.length) throw new Error(`Unbekannte Signale: ${unknown.join(', ')}`);
  const sigs = ids.map(id => idx.get(id));
  const strong = sigs.filter(s => s.kind === 'insight' || s.kind === 'pattern');
  if (!strong.length && rec.annahme !== true) {
    throw new Error('Kein Signal: Nenne ein Insight oder Pattern – oder halte die Entscheidung ausdrücklich als Annahme fest.');
  }

  const id = nextId(model);
  const datum = today();
  const label = one(rec.label) || chosen.label;
  const titel = one(rec.titel) || `${label} für „${n.title || n.id}“`;
  const verworfen = options.filter(o => o.ref !== chosen.ref).map(o => {
    const given = (rec.verworfen || []).find(v => v.ref === o.ref);
    return { ...o, warum: one(given?.warum) || 'ohne Angabe' };
  });
  const refs = new Set(options.map(o => o.ref));
  const notes = rec.notizen === false ? [] : loadNotes(model).filter(x => refs.has(x.ref) && x.text);
  const optLabel = ref => options.find(o => o.ref === ref)?.label || ref;
  const people = (rec.beteiligte || []).map(one).filter(Boolean);
  const status = rec.status === 'vorgeschlagen' ? 'vorgeschlagen' : 'entschieden';
  const list = kinds => sigs.filter(s => kinds.includes(s.kind)).map(s => s.id).join(', ');

  const L = [
    '---',
    `id: ${id}`,
    `datum: ${datum}`,
    `status: ${status}`,
    `flow: ${f.id}`,
    `knoten: ${n.id}`,
    `gegenstand: Screen „${one(n.title || n.id)}“ (${n.ref})`,
    `gewaehlt: ${chosen.ref}`,
    `signale: [${list(['insight', 'pattern'])}]`,
    `annahmen: [${list(['annahme', 'frage'])}${!strong.length ? `${list(['annahme', 'frage']) ? ', ' : ''}ohne Signal` : ''}]`,
    `beteiligte: [${people.join(', ')}]`,
    `wieder_pruefen: ${one(rec.wieder) || '–'}`,
    '---',
    '',
    `# ${titel}`,
    '',
    `**Gewählt:** ${label} (\`${chosen.ref}\`)`,
    '',
    `**Warum:** ${grund}`,
    '',
    '**Verworfen:**',
    ...verworfen.map(v => `- ${v.label} (\`${v.ref}\`) – ${v.warum}`),
    '',
    '**Signale:**',
    ...(strong.length ? strong.map(s => `- ${s.id} · ${s.text} (${KIND[s.kind]}${s.level ? `, ${s.level}` : ''})`) : ['- keines – die Entscheidung ist eine Annahme und sollte geprüft werden']),
  ];
  const weak = sigs.filter(s => s.kind === 'annahme' || s.kind === 'frage');
  if (weak.length) L.push('', '**Annahmen und offene Fragen:**', ...weak.map(s => `- ${s.id} · ${s.text} (${KIND[s.kind]})`));
  if (notes.length) L.push('', '**Notizen des Teams (keine Signale):**', ...notes.map(x => `- ${optLabel(x.ref)} · ${x.typ}: ${one(x.text)}`));
  L.push('', `**Wieder prüfen, wenn:** ${one(rec.wieder) || '–'}`, '');

  let file = path.join(model.wf, DECISIONS_DIR, `${datum}-${slugify(titel) || id.toLowerCase()}.md`);
  for (let k = 2; fs.existsSync(file); k++) file = file.replace(/(-\d+)?\.md$/, `-${k}.md`);
  writeTracked(file, L.join('\n'));
  return { id, file: path.relative(model.wf, file).split(path.sep).join('/'), gewaehlt: chosen.ref, wechsel: chosen.ref !== n.ref };
}
