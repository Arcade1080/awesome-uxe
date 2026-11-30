// Testhilfen: Kopie des Beispielprojekts in einem temporären Verzeichnis.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import readline from 'node:readline';

export const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EXAMPLE = path.join(PLUGIN, 'examples', 'acme-health');
export const CLI = path.join(PLUGIN, 'bin', 'wireflow');

const temps = [];
process.on('exit', () => temps.forEach(d => fs.rmSync(d, { recursive: true, force: true })));

// Kopiert das Beispiel; node_modules wird verlinkt, @acme/ui zeigt auf die Kopie (wie ein Workspace).
export function tempProject() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'wireflow-test-')));
  temps.push(dir);
  fs.cpSync(EXAMPLE, dir, { recursive: true, filter: src => !src.split(path.sep).includes('node_modules') });
  const nm = path.join(EXAMPLE, 'node_modules');
  const tnm = path.join(dir, 'node_modules');
  fs.mkdirSync(path.join(tnm, '@acme'), { recursive: true });
  fs.symlinkSync(path.join(dir, 'packages', 'acme-ui'), path.join(tnm, '@acme', 'ui'), 'dir');
  if (fs.existsSync(nm)) {
    for (const e of fs.readdirSync(nm)) if (e !== '@acme') fs.symlinkSync(path.join(nm, e), path.join(tnm, e));
  }
  return dir;
}

export const hasRenderer = () => fs.existsSync(path.join(EXAMPLE, 'node_modules', 'esbuild')) && fs.existsSync(path.join(EXAMPLE, 'node_modules', 'react-dom'));

export const read = (root, rel) => fs.readFileSync(path.join(root, '.wireflow', rel), 'utf8');
export const ids = src => [...src.matchAll(/data-wf="([\w-]+)"/g)].map(m => m[1]);

// MCP-Server als Kindprozess; sammelt Antworten und Benachrichtigungen (Kanal).
export function mcp(root, dataDir) {
  const proc = spawn(process.execPath, [CLI, 'mcp'], {
    env: { ...process.env, WIREFLOW_ROOT: root, WIREFLOW_INBOX_DIR: dataDir, WIREFLOW_PORT: '0' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const pending = new Map();
  const notes = [];
  let wake = null;
  readline.createInterface({ input: proc.stdout }).on('line', line => {
    const msg = JSON.parse(line);
    if (msg.id != null) { pending.get(msg.id)?.(msg); pending.delete(msg.id); } else { notes.push(msg); wake?.(); }
  });
  let n = 0;
  const call = (method, params) => new Promise(resolve => {
    const id = ++n;
    pending.set(id, resolve);
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const tool = async (name, args = {}) => {
    const r = await call('tools/call', { name, arguments: args });
    const text = r.result.content[0].text;
    try { return { data: JSON.parse(text), isError: !!r.result.isError }; } catch { return { data: text, isError: !!r.result.isError }; }
  };
  const note = (ms = 3000) => new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('keine Kanal-Nachricht')), ms);
    const check = () => { if (notes.length) { clearTimeout(t); resolve(notes.shift()); } else wake = check; };
    check();
  });
  return { call, tool, note, close: () => proc.kill() };
}
