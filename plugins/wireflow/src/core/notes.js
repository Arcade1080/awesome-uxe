// Notizen des Teams an Screens und Varianten – .wireflow/notes.json.
// Sie halten fest, was beim Vergleichen auffällt (Gut, Problem, Frage, Idee),
// und fließen in Begründungen und Entscheidungen ein. Notizen sind keine Signale:
// Sie zeigen, was das Team denkt, nicht, was belegt ist.
import crypto from 'node:crypto';
import path from 'node:path';
import { readJson, writeJson } from './project.js';

export const NOTE_TYPES = ['gut', 'problem', 'frage', 'idee'];
export const NOTES_FILE = 'notes.json';

const pos = v => Math.max(0, Math.min(100, Math.round(Number(v) * 10) / 10));
const clip = (s, n) => String(s ?? '').slice(0, n);

export function loadNotes(model) {
  const d = readJson(path.join(model.wf, NOTES_FILE), { notes: [] });
  return Array.isArray(d.notes) ? d.notes : [];
}

export function applyNoteOp(model, op = {}) {
  const notes = loadNotes(model);
  const find = id => {
    const n = notes.find(x => x.id === id);
    if (!n) throw new Error(`Notiz ${id} nicht gefunden`);
    return n;
  };
  const type = t => {
    if (!NOTE_TYPES.includes(t)) throw new Error(`Art der Notiz: ${NOTE_TYPES.join(', ')}`);
    return t;
  };
  let id = op.id || null;
  switch (op.op) {
    case 'add': {
      if (!model.screens[op.ref]) throw new Error(`Screen ${op.ref} nicht gefunden`);
      id = `nt_${crypto.randomBytes(4).toString('hex')}`;
      notes.push({
        id, ref: op.ref, x: pos(op.x ?? 50), y: pos(op.y ?? 50),
        typ: type(op.typ || 'gut'), text: clip(op.text, 2000), by: clip(op.by || 'Team', 80), at: new Date().toISOString(),
      });
      break;
    }
    case 'update': {
      const n = find(op.id);
      if (op.text != null) n.text = clip(op.text, 2000);
      if (op.typ != null) n.typ = type(op.typ);
      if (op.x != null) n.x = pos(op.x);
      if (op.y != null) n.y = pos(op.y);
      break;
    }
    case 'remove': {
      find(op.id);
      notes.splice(notes.findIndex(x => x.id === op.id), 1);
      break;
    }
    default:
      throw new Error(`Unbekannte Notiz-Operation: ${op.op}`);
  }
  writeJson(path.join(model.wf, NOTES_FILE), { notes });
  return { file: NOTES_FILE, id };
}
