'use strict';
// VMX docs MCP: the VMX MCP guide, the AngelScript script API, the host docs, the playbook and the example scripts,
// served read-only over MCP's Streamable HTTP transport (JSON answers, no stream). Every request needs the key.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const web = require('./web');

const PORT = Number(process.env.PORT || 8112);
const HOST = process.env.HOST || '127.0.0.1';
const KEY = process.env.VMX_DOCS_KEY || '';
const DOCS = process.env.DOCS_DIR || path.join(__dirname, 'docs');
const VERSION = '1.0.0';
const MAX_BODY = 1 << 20;
const PER_MINUTE = 240;

const INSTRUCTIONS = [
  'Documentation for the VMX MCP (our hypervisor memory server) and the AngelScript script host (ashost).',
  'Scripts for the VMX MCP are AngelScript (.as).',
  'Before writing a script: read_doc guide/script-writing.md (how to write scripts well: method, reads, drawing, writes, aim, traps), call api_reference for the exact function names, and read_doc guide/vmx-mcp.md for how to run it.',
  'Use search_docs to find a topic; read_doc to read a file (whole or one section); examples/*.as are working scripts.',
].join(' ');

function load() {
  const index = JSON.parse(fs.readFileSync(path.join(DOCS, 'index.json'), 'utf8'));
  const docs = index.docs.map((d) => {
    const text = fs.readFileSync(path.join(DOCS, d.path), 'utf8').replace(/\r\n/g, '\n');
    return { ...d, text, lines: text.split('\n'), sections: sections(d.path, text) };
  });
  return { built: index.built, docs };
}

// Markdown splits at its headings; a script at its top-level functions and classes, in windows of 80 lines at most.
function sections(file, text) {
  const lines = text.split('\n');
  const out = [];
  let cur = { title: '(top)', from: 0 };
  const md = file.endsWith('.md');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const head = md ? l.match(/^(#{1,4})\s+(.+)/) : l.match(/^(?:class\s+\w+|[A-Za-z_][\w<>@&:\s]*\s+[A-Za-z_]\w*\s*\([^;]*\)\s*$)/);
    const long = !md && i - cur.from >= 80;
    if ((head || long) && i > cur.from) {
      out.push({ ...cur, to: i });
      cur = { title: head ? (md ? head[2].trim() : l.trim()) : cur.title + ' (cont.)', from: i };
    } else if (head && i === cur.from) {
      cur.title = md ? head[2].trim() : l.trim();
    }
  }
  out.push({ ...cur, to: lines.length });
  return out;
}

let STORE = load();

function words(q) {
  return String(q || '').toLowerCase().split(/[^a-z0-9_]+/).filter((w) => w.length > 1);
}

function hits(query, limit, kind) {
  const terms = words(query);
  if (!terms.length) return [];
  const found = [];
  for (const d of STORE.docs) {
    if (kind && d.kind !== kind) continue;
    for (const s of d.sections) {
      const body = d.lines.slice(s.from, s.to).join('\n');
      const low = body.toLowerCase(), title = s.title.toLowerCase();
      let score = 0, all = true;
      for (const t of terms) {
        const n = low.split(t).length - 1;
        if (!n) all = false;
        score += Math.min(n, 12) + (title.includes(t) ? 8 : 0) + (d.title.toLowerCase().includes(t) ? 2 : 0);
      }
      if (!score) continue;
      if (all) score *= 2;
      const at = low.indexOf(terms[0]);
      const from = Math.max(0, at - 160);
      found.push({ score, path: d.path, section: s.title, line: s.from + 1, snippet: body.slice(from, from + 420).replace(/\s+/g, ' ').trim() });
    }
  }
  found.sort((a, b) => b.score - a.score);
  return found.slice(0, limit);
}

function search(query, limit, kind) {
  if (!words(query).length) return 'Give a query of at least one word.';
  const top = hits(query, limit, kind);
  if (!top.length) return 'Nothing found for: ' + query;
  return top.map((h, i) => `${i + 1}. ${h.path} : ${h.section} (line ${h.line})\n   ${h.snippet}`).join('\n\n') +
    '\n\nRead one with read_doc {path, section} or {path, start_line}.';
}

function find(p) {
  const want = String(p || '').replace(/\\/g, '/').replace(/^\/+/, '');
  return STORE.docs.find((d) => d.path === want) || STORE.docs.find((d) => d.path.endsWith('/' + want) || path.basename(d.path) === want);
}

function read(args) {
  const d = find(args.path);
  if (!d) return { error: 'No such doc: ' + args.path + '. list_docs names them.' };
  const max = Math.max(1, Math.min(Number(args.max_lines) || 400, 2000));
  let from = 0, to = d.lines.length;
  if (args.section) {
    const want = String(args.section).toLowerCase();
    const s = d.sections.find((x) => x.title.toLowerCase() === want) || d.sections.find((x) => x.title.toLowerCase().includes(want));
    if (!s) return { error: 'No section "' + args.section + '" in ' + d.path + '. Sections: ' + d.sections.map((x) => x.title).slice(0, 60).join(' | ') };
    from = s.from;
    to = s.to;
  } else if (args.start_line) {
    from = Math.max(0, Number(args.start_line) - 1);
  }
  const end = Math.min(to, from + max);
  const body = d.lines.slice(from, end).map((l, i) => String(from + i + 1).padStart(5) + '  ' + l).join('\n');
  const more = end < to ? `\n\n[lines ${from + 1}-${end} of ${d.lines.length}; more with start_line ${end + 1}]` : `\n\n[lines ${from + 1}-${end} of ${d.lines.length}]`;
  return { text: `# ${d.path}: ${d.title}\n\n${body}${more}` };
}

function api(filter) {
  const d = find('api/script-api.md');
  if (!filter) return d.text;
  const f = String(filter).toLowerCase();
  const out = [];
  d.lines.forEach((l, i) => {
    if (!l.startsWith('- `') || !l.toLowerCase().includes(f)) return;
    out.push(l.replace(/\s+$/, ''));
    for (let j = i + 1; j < d.lines.length && /^\s{2,}\S/.test(d.lines[j]); j++) out.push(d.lines[j]);
  });
  return out.length ? out.join('\n') : 'No script function matches "' + filter + '".';
}

const TOOLS = [
  { name: 'list_docs', description: 'Lists every document: the VMX MCP guide, the script API reference, the host docs, the playbook and the example scripts.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'search_docs', description: 'Searches all documents and example scripts by words. Answers the best sections with a snippet, file and line.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Words to look for' }, limit: { type: 'integer', description: 'Most results (default 8, max 30)' },
      kind: { type: 'string', enum: ['doc', 'api', 'example'], description: 'Only this kind of document' } }, required: ['query'], additionalProperties: false } },
  { name: 'read_doc', description: 'Reads a document or example script: whole, one section (by its heading or function name), or from a line.',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: 'As list_docs names it, e.g. guide/vmx-mcp.md or examples/example.as' },
      section: { type: 'string' }, start_line: { type: 'integer' }, max_lines: { type: 'integer', description: 'Default 400, max 2000' } }, required: ['path'], additionalProperties: false } },
  { name: 'api_reference', description: 'The AngelScript script API: every function and type a VMX script can call, with exact signatures. A filter keeps only matching lines (e.g. "read_", "draw", "setting", "write").',
    inputSchema: { type: 'object', properties: { filter: { type: 'string' } }, additionalProperties: false } },
];

function call(name, args) {
  args = args || {};
  switch (name) {
    case 'list_docs':
      return { text: `${STORE.docs.length} documents (built ${STORE.built}):\n\n` + STORE.docs.map((d) => `- ${d.path} [${d.kind}, ${d.lines.length} lines]: ${d.title}`).join('\n') };
    case 'search_docs':
      return { text: search(args.query, Math.max(1, Math.min(Number(args.limit) || 8, 30)), args.kind) };
    case 'read_doc':
      return read(args);
    case 'api_reference':
      return { text: api(args.filter) };
    default:
      return { error: 'Unknown tool: ' + name };
  }
}

function rpc(msg) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return { jsonrpc: '2.0', id: msg && msg.id !== undefined ? msg.id : null, error: { code: -32600, message: 'Invalid request' } };
  const id = msg.id;
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  if (id === undefined) return null;  // a notification: nothing to answer
  switch (msg.method) {
    case 'initialize':
      return reply({ protocolVersion: (msg.params && msg.params.protocolVersion) || '2025-03-26', capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'vmx-docs', version: VERSION }, instructions: INSTRUCTIONS });
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const p = msg.params || {};
      const r = call(p.name, p.arguments);
      return reply(r.error ? { content: [{ type: 'text', text: r.error }], isError: true } : { content: [{ type: 'text', text: r.text }] });
    }
    default:
      return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + msg.method } };
  }
}

function authorised(req) {
  if (!KEY) return false;
  const h = req.headers['authorization'] || '';
  const given = h.startsWith('Bearer ') ? h.slice(7).trim() : String(req.headers['x-vmx-key'] || '').trim();
  const a = Buffer.from(given), b = Buffer.from(KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const seen = new Map();
function limited(ip) {
  const now = Date.now();
  const r = seen.get(ip) || { at: now, n: 0 };
  if (now - r.at > 60000) { r.at = now; r.n = 0; }
  r.n++;
  seen.set(ip, r);
  if (seen.size > 5000) seen.clear();
  return r.n > PER_MINUTE;
}

function send(res, code, body, extra) {
  const text = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(extra || {}) });
  res.end(text);
}

function handler(req, res) {
  let parsed;
  try { parsed = new URL(req.url, 'http://docs.local'); } catch (e) { return send(res, 400, { error: 'bad request' }); }
  const url = parsed.pathname;
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return send(res, 429, { error: 'too many requests' });
  // a browser: the same docs as pages, behind the same key (web.js)
  if (url !== '/mcp' && url !== '/docs-mcp/mcp') {
    if (!KEY) return send(res, 503, { error: 'no key set' });
    if (!web.serve(req, res, parsed, { key: KEY, store: STORE, search: hits, ip })) send(res, 404, { error: 'not found' });
    return;
  }
  if (!authorised(req)) return send(res, 401, { error: 'a key is needed: Authorization: Bearer <key>' }, { 'WWW-Authenticate': 'Bearer' });
  if (req.method === 'GET') return send(res, 405, { error: 'this server answers POST only (no event stream)' }, { Allow: 'POST' });
  if (req.method === 'DELETE') return send(res, 200, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' }, { Allow: 'POST' });
  let size = 0;
  const parts = [];
  req.on('data', (c) => {
    size += c.length;
    if (size > MAX_BODY) { send(res, 413, { error: 'too large' }); req.destroy(); return; }
    parts.push(c);
  });
  req.on('end', () => {
    if (res.writableEnded) return;
    let msg;
    try { msg = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch (e) { return send(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
    const out = Array.isArray(msg) ? msg.map(rpc).filter(Boolean) : rpc(msg);
    if (out === null || (Array.isArray(out) && !out.length)) { res.writeHead(202); return res.end(); }
    send(res, 200, out);
  });
}

if (require.main === module) {
  if (!KEY || KEY.length < 24) {
    console.error('vmx-docs: VMX_DOCS_KEY is not set (24 characters at least): not starting');
    process.exit(2);
  }
  process.on('SIGHUP', () => { STORE = load(); console.log('vmx-docs: docs reloaded, ' + STORE.docs.length + ' documents'); });
  http.createServer(handler).listen(PORT, HOST, () => console.log(`vmx-docs ${VERSION}: ${STORE.docs.length} documents on http://${HOST}:${PORT}/mcp`));
}

module.exports = { rpc, search, hits, read, api, sections, handler };
