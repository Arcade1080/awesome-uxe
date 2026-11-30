import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { loadProject } from '../src/core/project.js';
import { applyNoteOp, loadNotes } from '../src/core/notes.js';
import { recordDecision, loadDecisions } from '../src/core/decisions.js';
import { createBridge, monitorLine } from '../src/mcp/bridge.js';
import { tempProject, read, hasRenderer, mcp } from './helpers.js';

let chromium = null;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* optional */ }

test('Notizen: an Fassungen setzen, ändern, löschen – nur bekannte Screens und Arten', () => {
  const root = tempProject();
  const m = loadProject(root);
  assert.equal(loadNotes(m).length, 3, 'Beispiel bringt drei Notizen mit');
  const r = applyNoteOp(m, { op: 'add', ref: 'screens/profil--frei.screen.tsx', x: 120, y: 40, typ: 'problem', text: 'Belegte Tage sehen aus wie freie.' });
  let n = loadNotes(loadProject(root)).find(x => x.id === r.id);
  assert.equal(n.x, 100, 'Position wird auf 0–100 % begrenzt');
  applyNoteOp(loadProject(root), { op: 'update', id: r.id, typ: 'frage', text: 'Sind belegte Tage klar?' });
  n = loadNotes(loadProject(root)).find(x => x.id === r.id);
  assert.deepEqual([n.typ, n.text], ['frage', 'Sind belegte Tage klar?']);
  assert.throws(() => applyNoteOp(loadProject(root), { op: 'update', id: r.id, typ: 'super' }), /Art der Notiz/);
  assert.throws(() => applyNoteOp(loadProject(root), { op: 'add', ref: 'screens/gibtsnicht.screen.tsx' }), /nicht gefunden/);
  applyNoteOp(loadProject(root), { op: 'remove', id: r.id });
  assert.equal(loadNotes(loadProject(root)).length, 3);
});

test('Entscheidung: nur mit Begründung und Signal – oder ausdrücklich als Annahme', () => {
  const root = tempProject();
  const base = { flow: 'flw_buchung', knoten: 'scr_profil', waehlt: 'screens/profil--naechster.screen.tsx' };
  assert.throws(() => recordDecision(loadProject(root), { ...base, grund: 'zu kurz' }), /Begründung/);
  assert.throws(() => recordDecision(loadProject(root), { ...base, grund: 'Kurzfristige sind mit einem Tipp fertig.', signale: ['ann_slot_5min'] }), /Kein Signal/);
  assert.throws(() => recordDecision(loadProject(root), { ...base, grund: 'Kurzfristige sind mit einem Tipp fertig.', signale: ['ins_erfunden'] }), /Unbekannte Signale/);
  assert.throws(() => recordDecision(loadProject(root), { ...base, waehlt: 'screens/login.screen.tsx', grund: 'Kurzfristige sind mit einem Tipp fertig.', annahme: true }), /weder der Screen/);

  const r = recordDecision(loadProject(root), {
    ...base, grund: 'Kurzfristige sind mit einem Tipp fertig; der Termin ist sofort reserviert.',
    signale: ['ins_slot_weg', 'pattern:saving', 'ann_slot_5min'],
    verworfen: [{ ref: 'screens/profil.screen.tsx', warum: 'Drei Tipps bis zum Termin.' }],
    wieder: 'wenn der Test zu ann_slot_5min etwas anderes zeigt', beteiligte: ['Design'],
  });
  assert.equal(r.id, 'E-2', 'zählt die Entscheidung im Beispiel mit');
  assert.equal(r.wechsel, true);
  const md = read(root, r.file);
  assert.match(md, /^---\nid: E-2\n/);
  assert.match(md, /gewaehlt: screens\/profil--naechster\.screen\.tsx/);
  assert.match(md, /signale: \[ins_slot_weg, pattern:saving\]/);
  assert.match(md, /annahmen: \[ann_slot_5min\]/);
  assert.match(md, /- Profil & Termine \(`screens\/profil\.screen\.tsx`\) – Drei Tipps bis zum Termin\./);
  assert.match(md, /- Freie Termine je Tag \(`screens\/profil--frei\.screen\.tsx`\) – ohne Angabe/);
  assert.match(md, /Pattern des Design Systems/);
  assert.match(md, /\*\*Notizen des Teams \(keine Signale\):\*\*/);
  const listed = loadDecisions(loadProject(root)).find(d => d.id === 'E-2');
  assert.equal(listed.knoten, 'scr_profil');

  const a = recordDecision(loadProject(root), { ...base, grund: 'Wir probieren es erst einmal ohne Beleg aus.', annahme: true, notizen: false });
  assert.equal(a.id, 'E-3');
  assert.match(read(root, a.file), /annahmen: \[ohne Signal\]/);
  assert.match(read(root, a.file), /keines – die Entscheidung ist eine Annahme/);
});

test('Chat-Brücke: markierte Elemente gehen als Kontext an Claude', () => {
  const root = tempProject();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wireflow-data-'));
  process.env.WIREFLOW_INBOX_DIR = dir;
  const sent = [];
  try {
    const b = createBridge({ root, notify: (method, params) => sent.push(params) });
    b.userMessage({
      text: 'Mach das kompakter',
      selection: { knoten: 'scr_profil', werkstatt: 'ja' },
      context: [{ screen: 'screens/profil--naechster.screen.tsx', variante: 'Nächster Termin zuerst', element: 'card_next', komponente: 'Card' }, { screen: '' }],
    });
    assert.match(sent[0].content, /\[Markiert in der Werkstatt:\n- „Nächster Termin zuerst“ \(screens\/profil--naechster\.screen\.tsx\): Element card_next <Card>\]/);
    const inbox = b.inbox();
    assert.equal(inbox[0].kontext.length, 1, 'leere Einträge fallen weg');
    assert.match(monitorLine({ id: 'c1', text: 'x', context: inbox[0].kontext }), /Kontext \(markiert\): „Nächster Termin zuerst“/);
  } finally {
    delete process.env.WIREFLOW_INBOX_DIR;
  }
});

test('Werkstatt im Browser: eigener Screen, markieren, an Claude, Notiz, Wahl mit Begründung, zurück', { skip: (!chromium || !hasRenderer()) && 'Playwright oder Renderer fehlt' }, async () => {
  const root = tempProject();
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'wireflow-data-'));
  const c = mcp(root, data);
  const browser = await chromium.launch();
  try {
    await c.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    const { url } = (await c.tool('canvas_open')).data;
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.waitForSelector('.node[data-node="scr_profil"] .fwerk');
    assert.equal(await page.textContent('.node[data-node="scr_profil"] .fwerk'), '◇ 3');

    // Öffnen: eigener Screen mit drei Fassungen als echte Frames
    await page.click('.node[data-node="scr_profil"] .fwerk');
    await page.waitForSelector('#werk:not([hidden]) .wcol');
    assert.deepEqual(await page.$$eval('#werk .whd b', b => b.map(x => x.textContent)), ['Profil & Termine', 'Nächster Termin zuerst', 'Freie Termine je Tag']);
    await page.waitForFunction(() => [...document.querySelectorAll('#werk .wframe iframe')].length === 3 && [...document.querySelectorAll('#werk .wframe iframe')].every(f => f.contentDocument?.querySelector('[data-wf="btn_weiter"]')), null, { timeout: 15000 });
    assert.equal(await page.evaluate(() => document.querySelector('#werk .wcol[data-ref="screens/profil--naechster.screen.tsx"] iframe').contentDocument.querySelector('[data-wf="btn_weiter"]').textContent), 'Termin nehmen');
    assert.ok(await page.evaluate(() => document.getElementById('app').inert), 'Canvas dahinter ist inaktiv');

    // Markieren: Elemente in zwei Fassungen → Kontext im Chat, Kombinieren wird angeboten
    const clickEl = async (ref, id) => {
      await page.waitForFunction(([r, i]) => { const f = document.querySelector(`#werk .wcol[data-ref="${r}"] iframe`); return f?.contentDocument?.querySelector(`[data-wf="${i}"]`); }, [ref, id]);
      const box = await page.evaluate(([r, i]) => {
        const col = document.querySelector(`#werk .wcol[data-ref="${r}"]`);
        const el = col.querySelector('iframe').contentDocument.querySelector(`[data-wf="${i}"]`).getBoundingClientRect();
        const ov = col.querySelector('.wov').getBoundingClientRect();
        const k = ov.width / col.querySelector('.wframe').offsetWidth;
        return { x: ov.left + (el.left + el.width / 2) * k, y: ov.top + (el.top + Math.min(el.height / 2, 10)) * k };
      }, [ref, id]);
      // erst wenn der Frame seine Element-Boxen gemeldet hat, zeigt das Überfahren eine Markierung
      await page.mouse.move(box.x, box.y);
      await page.waitForSelector(`#werk .wcol[data-ref="${ref}"] .wov .whov, #werk .wcol[data-ref="${ref}"] .wov .wsel`);
      await page.mouse.click(box.x, box.y);
    };
    await clickEl('screens/profil--naechster.screen.tsx', 'card_next');
    await clickEl('screens/profil--frei.screen.tsx', 'ch_tag');
    await page.waitForFunction(() => document.querySelectorAll('#werk .wctx .chip').length === 2);
    assert.match(await page.textContent('#werk .wctx'), /Nächster Termin zuerst · card_next <Card>/);
    assert.ok(await page.$('#werk .wcol[data-ref="screens/profil--naechster.screen.tsx"] .wsel'), 'Markierung in der Fassung');
    assert.deepEqual(await page.$$eval('#werk .wact', b => b.map(x => x.textContent)), ['Kombinieren → neue Variante', 'Unterschiede zusammenfassen', 'Signale je Fassung']);

    // Beschreiben und senden: geht mit Kontext an Claude
    await page.fill('#werk [data-key="werk:input"]', 'Die Karte aus der einen, die Tage aus der anderen');
    await page.click('#werk .wcomp .btn.ai');
    const note = await c.note();
    assert.equal(note.params.meta.werkstatt, 'ja');
    assert.match(note.params.content, /Markiert in der Werkstatt:\n- „Nächster Termin zuerst“ \(screens\/profil--naechster\.screen\.tsx\): Element card_next <Card>\n- „Freie Termine je Tag“ \(screens\/profil--frei\.screen\.tsx\): Element ch_tag <ChipGroup>/);
    await page.waitForSelector('#werk .cmsg.user .cctx .chip');
    assert.equal(await page.$$eval('#werk .wctx .chip', x => x.length), 0, 'Kontext ist mit der Nachricht verschickt');
    await c.tool('canvas_reply', { chat_id: note.params.meta.chat_id, text: 'Lege ich als **Kombination** an.' });
    await page.waitForSelector('#werk .cmsg.claude b');

    // Notiz an der Stelle setzen
    await page.click('#werk .wtools button:has-text("Notiz")');
    const ov = await page.locator('#werk .wcol[data-ref="screens/profil--frei.screen.tsx"] .wov').boundingBox();
    await page.mouse.click(ov.x + ov.width / 2, ov.y + ov.height * 0.3);
    await page.waitForSelector('#werk .wnote input');
    await page.fill('#werk .wnote input', 'Belegte Tage sehen aus wie freie.');
    await page.click('#werk .wnote .wtyps button:has-text("Problem")');
    await page.waitForFunction(() => document.querySelector('#werk .wnote .wtyps button.t-problem')?.getAttribute('aria-pressed') === 'true');
    await page.click('#werk .wnote .btn.pri');
    await page.waitForFunction(() => !document.querySelector('#werk .wnote') && document.querySelectorAll('#werk .wcol[data-ref="screens/profil--frei.screen.tsx"] .wpin').length === 2);
    const saved = JSON.parse(read(root, 'notes.json')).notes.find(n => n.text === 'Belegte Tage sehen aus wie freie.');
    assert.equal(saved.typ, 'problem');
    assert.ok(Math.abs(saved.y - 30) < 3, `Position ${saved.y}`);

    // Wählen mit Begründung: Kopf der Fassung markieren → „… wählen“ → Signale → festhalten
    await page.click('#werk .wtools button:has-text("Auswählen")');
    await page.click('#werk .wcol[data-ref="screens/profil--naechster.screen.tsx"] .whd');
    await page.click('#werk .wact.pick');
    await page.waitForSelector('#werk .wform');
    assert.match(await page.inputValue('#werk [data-key="werk:wn:screens/profil--frei.screen.tsx"]'), /Belegte Tage/, '„Warum nicht“ aus Problem-Notizen vorbelegt');
    assert.equal(await page.isDisabled('#werk .wform .btn.pri'), true);
    await page.fill('#werk-reason', 'Kurzfristige sind mit einem Tipp fertig; der Termin ist sofort reserviert.');
    assert.equal(await page.isDisabled('#werk .wform .btn.pri'), true, 'ohne Signal noch nicht');
    await page.click('#werk .wsig[data-key="sig:ins_slot_weg"]');
    await page.click('#werk .wsig[data-key="sig:pattern:saving"]');
    assert.equal(await page.inputValue('#werk-reason'), 'Kurzfristige sind mit einem Tipp fertig; der Termin ist sofort reserviert.', 'Text bleibt beim Neuzeichnen');
    await page.click('#werk .wform .btn.pri');
    await page.waitForFunction(() => !document.querySelector('#werk .wform'));
    const decision = fs.readdirSync(path.join(root, '.wireflow/decisions')).find(f => f !== '2026-11-24-gastbuchung.md');
    const md = read(root, `decisions/${decision}`);
    assert.match(md, /id: E-2/);
    assert.match(md, /signale: \[ins_slot_weg, pattern:saving\]/);
    assert.match(md, /Freie Termine je Tag.*Belegte Tage sehen aus wie freie\./);
    const flow = JSON.parse(read(root, 'flows/buchung.flow.json'));
    assert.equal(flow.nodes.find(x => x.id === 'scr_profil').ref, 'screens/profil--naechster.screen.tsx', 'gewählte Fassung ist im Flow');
    await page.waitForFunction(() => document.querySelector('#werk .wcol .whd b')?.textContent === 'Profil & Termine' && document.querySelector('#werk .wcol').dataset.ref === 'screens/profil--naechster.screen.tsx');
    assert.match(await page.textContent('#werk .wcol[data-ref="screens/profil--naechster.screen.tsx"] .whd'), /im Flow.*✓ E-2/);

    // Zurück zum Canvas: Esc
    await page.keyboard.press('Escape');
    await page.waitForSelector('#werk', { state: 'hidden' });
    assert.match(await page.textContent('#toasts'), /Zurück aus der Werkstatt\. E-2/);
    assert.equal(await page.evaluate(() => document.getElementById('app').inert), false);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    c.close();
  }
});

test('MCP: notes_list und decision_record für Claude', async () => {
  const root = tempProject();
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'wireflow-data-'));
  const c = mcp(root, data);
  try {
    await c.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    const notes = await c.tool('notes_list', { ref: 'screens/profil.screen.tsx' });
    assert.equal(notes.data.notizen.length, 1);
    assert.equal(notes.data.notizen[0].typ, 'problem');
    const bad = await c.tool('decision_record', { flow: 'flw_buchung', knoten: 'scr_profil', waehlt: 'screens/profil--frei.screen.tsx', grund: 'Freie Termine je Tag helfen beim Wählen.' });
    assert.equal(bad.isError, true, 'ohne Signal abgelehnt');
    const ok = await c.tool('decision_record', { flow: 'flw_buchung', knoten: 'scr_profil', waehlt: 'screens/profil--frei.screen.tsx', grund: 'Freie Termine je Tag helfen beim Wählen.', signale: ['ins_frei'] });
    assert.equal(ok.data.festgehalten, 'E-2');
    assert.match(read(root, ok.data.datei.replace(/^\.wireflow\//, '')), /beteiligte: \[Claude\]/);
    assert.equal(JSON.parse(read(root, 'flows/buchung.flow.json')).nodes.find(x => x.id === 'scr_profil').ref, 'screens/profil--frei.screen.tsx');
  } finally {
    c.close();
  }
});
