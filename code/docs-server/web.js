'use strict';
// The same docs for a browser: a key login (the key once, then a signed cookie that is not the key), the list,
// a doc or script rendered, and search. No script runs in the page; every path is one the index names.
const crypto = require('crypto');

const BASE = '/docs-mcp';
const COOKIE = 'vmxdocs';
const DAYS = 30;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// A small Markdown: fences, headings, tables, lists, quotes, rules, inline code / bold / italics / links. Escaped first.
function inline(t) {
  const codes = [];
  t = esc(t).replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\n]+)\*(?=[^*\w]|$)/g, '$1<i>$2</i>');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) => (/^(https?:|#|\.{0,2}\/)/.test(href) && !/^javascript:/i.test(href) ? `<a href="${href}">${label}</a>` : label));
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => '<code>' + codes[Number(i)] + '</code>');
}

function slug(t) {
  return t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function markdown(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      const body = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) body.push(lines[i]);
      i++;
      out.push('<pre><code>' + esc(body.join('\n')) + '</code></pre>');
      continue;
    }
    const h = l.match(/^(#{1,6})\s+(.+)/);
    if (h) {
      const n = h[1].length, text = inline(h[2]);
      out.push(`<h${n} id="${slug(h[2])}">${text}</h${n}>`);
      i++;
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
      const head = cells(l);
      i += 2;
      const rows = [];
      for (; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++) rows.push(cells(lines[i]));
      out.push('<table><thead><tr>' + head.map((c) => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l);
      const items = [];
      for (; i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i]); i++) {
        let item = lines[i].replace(/^\s*([-*]|\d+\.)\s+/, '');
        while (i + 1 < lines.length && /^\s{2,}\S/.test(lines[i + 1]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i + 1])) item += (/\s{2}$/.test(item) ? '\u0001' : ' ') + lines[++i].trim();
        items.push('<li>' + inline(item).split('\u0001').map((x) => x.trim()).join('<br><span class="desc">') + (item.includes('\u0001') ? '</span>' : '') + '</li>');
      }
      out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>'));
      continue;
    }
    if (/^>\s?/.test(l)) {
      const q = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]); i++) q.push(lines[i].replace(/^>\s?/, ''));
      out.push('<blockquote>' + inline(q.join(' ')) + '</blockquote>');
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (!l.trim()) { i++; continue; }
    const p = [l];
    for (i++; i < lines.length && lines[i].trim() && !/^(#|```|>|\s*([-*]|\d+\.)\s|\s*\|)/.test(lines[i]); i++) p.push(lines[i]);
    out.push('<p>' + inline(p.join(' ')) + '</p>');
  }
  return out.join('\n');
}

function script(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  return '<pre class="src"><code>' + lines.map((l, i) => `<span class="ln">${i + 1}</span>${esc(l)}`).join('\n') + '</code></pre>';
}

const CSS = `
:root{color-scheme:dark;--bg:#101011;--panel:#161618;--line:#2b2b2f;--text:#e9e9ec;--body:#d6d6da;--dim:#9b9ba3;--faint:#6d6d75;--accent:#ff5c9d;--accent-strong:#ff2e88;
--font:"Inter",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--mono:"JetBrains Mono",ui-monospace,Consolas,monospace;--top:64px}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg)}
body{color:var(--body);font:16px/1.65 var(--font);-webkit-font-smoothing:antialiased}
::selection{background:rgba(255,46,136,.35)}
a{color:var(--accent)}
.topbar{position:sticky;top:0;z-index:5;height:var(--top);display:grid;grid-template-columns:300px minmax(0,1fr) 300px;align-items:center;padding:0 32px;background:rgba(16,16,17,.92);backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
.brand{display:inline-flex;align-items:center;gap:12px;color:var(--text);text-decoration:none;font-weight:700;font-size:18px;letter-spacing:-.01em}
.brand img{width:26px;height:26px;image-rendering:pixelated}
.brand b{font:700 17px/1 "Silkscreen","Courier New",monospace;letter-spacing:.16em}
.find{justify-self:center;width:min(520px,100%);position:relative}
.find svg{position:absolute;left:13px;top:50%;transform:translateY(-50%);width:16px;height:16px;fill:none;stroke:var(--dim);stroke-width:2}
.find input{width:100%;height:40px;padding:0 14px 0 38px;border-radius:10px;border:1px solid var(--line);background:#202023;color:var(--text);font:15px var(--font);outline:none}
.find input:focus{border-color:#4a4a50}
.out{justify-self:end;display:flex;gap:10px;align-items:center}.out form{margin:0}
.btn.link{display:inline-flex;align-items:center;text-decoration:none;color:var(--text)}
.btn{height:36px;padding:0 14px;border-radius:9px;border:1px solid var(--line);background:#202023;color:var(--text);font:600 14px var(--font);cursor:pointer}
.btn:hover{border-color:#4a4a50}
.btn.accent{background:var(--accent-strong);border-color:var(--accent-strong);color:#fff}
.layout{position:relative;z-index:1;display:grid;grid-template-columns:300px minmax(0,1fr) 300px;gap:0;max-width:1600px;margin:0 auto}
nav.side{position:sticky;top:var(--top);align-self:start;height:calc(100vh - var(--top));overflow:auto;padding:32px 24px 40px 64px}
nav.side h4{margin:22px 0 6px;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--faint)}nav.side h4:first-child{margin-top:0}
nav.side a{display:block;padding:6px 0;color:var(--body);text-decoration:none;font-size:15px;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
nav.side a:hover{color:var(--text)}nav.side a.on{color:var(--accent);font-weight:500}
main{min-width:0;padding:32px 40px 120px;max-width:860px;width:100%;justify-self:center}
aside.toc{position:sticky;top:var(--top);align-self:start;max-height:calc(100vh - var(--top));overflow:auto;padding:36px 32px}
aside.toc h4{margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--text)}
aside.toc a{display:block;padding:5px 0;color:var(--dim);text-decoration:none;font-size:14.5px;line-height:1.4}
aside.toc a:hover{color:var(--text)}aside.toc a.sub{padding-left:14px;border-left:1px solid var(--line);margin-left:2px}
h1,h2,h3,h4{color:var(--text);font-weight:700;letter-spacing:-.02em;line-height:1.2;scroll-margin-top:calc(var(--top) + 16px)}
h1{font-size:38px;margin:4px 0 18px}
.lead{font-size:17px;color:var(--body);margin:0 0 8px}
.doc h1{font-size:30px;margin:44px 0 14px}
.doc h2{font-size:28px;margin:48px 0 14px}
.doc h3{font-size:22px;margin:36px 0 10px}
.doc h4,.doc h5{font-size:18px;margin:28px 0 8px}
.doc p{margin:0 0 16px}.doc ul,.doc ol{margin:0 0 18px;padding-left:24px}.doc li{margin:6px 0}
.doc li::marker{color:var(--dim)}
.doc li .desc{color:var(--dim);font-size:15px}
.doc b{color:var(--text);font-weight:600}
.doc a{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
code{font:.88em var(--mono);background:#2a2a2e;border:1px solid #34343a;border-radius:6px;padding:.1em .38em;color:#f1f1f3}
pre{margin:16px 0 22px;padding:16px 18px;background:var(--panel);border:1px solid var(--line);border-radius:10px;overflow:auto;line-height:1.55}
pre code{background:none;border:0;padding:0;font-size:13.5px;color:#e4e4e8}
pre.src{margin:0}.ln{display:inline-block;width:3.2em;color:var(--faint);user-select:none;text-align:right;margin-right:1.1em}
table{border-collapse:separate;border-spacing:0;margin:16px 0 24px;width:100%;font-size:15px;border:1px solid var(--line);border-radius:10px;overflow:hidden}
th,td{padding:10px 14px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
tr:last-child td{border-bottom:0}th{background:var(--panel);color:var(--text);font-weight:600}
blockquote{margin:18px 0;padding:14px 18px;border-radius:10px;border:1px solid rgba(255,92,157,.35);background:rgba(255,46,136,.07);color:var(--body)}
hr{border:0;border-top:1px solid var(--line);margin:32px 0}
.list{list-style:none;padding:0;margin:0 0 8px}.list li{padding:12px 0;border-bottom:1px solid var(--line)}.list li:last-child{border-bottom:0}
.list a{font-weight:600;text-decoration:none}.list .n{display:block;color:var(--dim);font-size:14px;margin-top:2px}
.hit{padding:16px 0;border-bottom:1px solid var(--line)}.hit:last-child{border-bottom:0}.hit a{font-weight:600;font-size:17px;text-decoration:none}
.hit .where{color:var(--faint);font-size:13px;margin-top:2px}.hit p{margin:6px 0 0;color:var(--body);font-size:15px}
.card{position:relative;z-index:1;width:min(440px,100% - 32px);margin:14vh auto 0;padding:32px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.card h1{font-size:28px;margin:0 0 8px}.card p{color:var(--dim);margin:0 0 18px}
.card input{width:100%;height:42px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:#202023;color:var(--text);font:15px var(--font);outline:none;margin-bottom:14px}
.card input:focus{border-color:#4a4a50}.err{color:#ff7b7b;margin:-4px 0 14px}
.bg,.sweep{position:fixed;inset:0;z-index:0;pointer-events:none}
.bg{background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%278%27 height=%278%27%3E%3Crect width=%271%27 height=%271%27 fill=%27%23171718%27/%3E%3C/svg%3E")}
@property --front{syntax:"<length>";inherits:false;initial-value:-400px}
.sweep{background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%278%27 height=%278%27%3E%3Crect width=%272%27 height=%272%27 fill=%27%2359505F%27/%3E%3Crect width=%271%27 height=%271%27 fill=%27%238C7E96%27/%3E%3C/svg%3E");
-webkit-mask-image:linear-gradient(135deg,transparent calc(var(--front) - 156px),rgba(0,0,0,.5) calc(var(--front) - 78px),#000 var(--front),rgba(0,0,0,.5) calc(var(--front) + 78px),transparent calc(var(--front) + 156px));
mask-image:linear-gradient(135deg,transparent calc(var(--front) - 156px),rgba(0,0,0,.5) calc(var(--front) - 78px),#000 var(--front),rgba(0,0,0,.5) calc(var(--front) + 78px),transparent calc(var(--front) + 156px));
animation:sweep 8s infinite}
@keyframes sweep{0%{--front:-160px;animation-timing-function:cubic-bezier(.45,0,.55,1)}52.5%{--front:calc(70.72vw + 70.72vh + 160px)}100%{--front:calc(70.72vw + 70.72vh + 160px)}}
@media(prefers-reduced-motion:reduce){.sweep{display:none}}
@media(max-width:1280px){.layout{grid-template-columns:260px minmax(0,1fr)}aside.toc{display:none}.topbar{grid-template-columns:260px minmax(0,1fr) auto}nav.side{padding-left:32px}}
@media(max-width:860px){.layout{grid-template-columns:1fr}nav.side{position:static;height:auto;padding:20px}.topbar{grid-template-columns:auto 1fr auto;gap:12px;padding:0 16px}main{padding:24px 18px 80px}}
`;

const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Silkscreen:wght@700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">';
let LOGO = '';
try { LOGO = require('fs').readFileSync(require('path').join(__dirname, 'docs', 'logo.txt'), 'utf8').trim(); } catch (e) {}
const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

function head(title) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#1b1b1d"><link rel="icon" href="/favicon.ico?v=3" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3"><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3"><title>${esc(title)} | VMX docs</title>${FONTS}<style>${CSS}</style></head>`;
}

function brand() {
  return `<a class="brand" href="${BASE}/">${LOGO ? '<img alt="" src="' + LOGO + '">' : ''}<b>VMXDOCS</b></a>`;
}

// The page's sections for "On this page": the h2 and h3 of a Markdown doc, outside its code.
function tocOf(text) {
  const out = [];
  let fence = false;
  for (const l of String(text).split('\n')) {
    if (/^```/.test(l)) { fence = !fence; continue; }
    const h = !fence && l.match(/^(#{2,3})\s+(.+)/);
    if (h) out.push({ level: h[1].length, text: h[2].replace(/[`*]/g, '') });
  }
  return out;
}

function page(name, intro, body, nav, q, toc) {
  const side = toc && toc.length ? '<aside class="toc"><h4>On this page</h4>' + toc.map((t) => `<a${t.level > 2 ? ' class="sub"' : ''} href="#${slug(t.text)}">${esc(t.text)}</a>`).join('') + '</aside>' : '<aside class="toc"></aside>';
  return head(name) + `<body><div class="bg"></div><div class="sweep"></div>
<header class="topbar">${brand()}<form class="find" action="${BASE}/search" method="get">${LENS}<input type="search" name="q" placeholder="Search..." value="${esc(q || '')}"></form>
<div class="out"><a class="btn link" href="${BASE}/download" download>Download</a><form action="${BASE}/logout" method="post"><button class="btn">Sign out</button></form></div></header>
<div class="layout"><nav class="side">${nav}</nav><main>${intro}${body}</main>${side}</div></body></html>`;
}

function intro(eyebrow, heading, lead) {
  return `<h1>${esc(heading)}</h1>${lead ? '<p class="lead">' + esc(lead) + '</p>' : ''}`;
}

function navOf(store, current) {
  const groups = [['Guides', 'doc'], ['API', 'api'], ['Example scripts', 'example']];
  return groups.map(([name, kind]) => '<h4>' + name + '</h4>' + store.docs.filter((d) => d.kind === kind)
    .map((d) => `<a href="${BASE}/doc/${d.path}"${d.path === current ? ' class="on"' : ''}>${esc(d.kind === 'example' ? d.path.split('/').pop() : d.title.split(':')[0])}</a>`).join('')).join('');
}

function loginPage(error) {
  return head('Sign in') + `<body><div class="bg"></div><div class="sweep"></div><header class="topbar">${brand()}</header>
<form class="card" action="${BASE}/login" method="post"><h1>Sign in</h1>
<p>The VMX MCP guide, the AngelScript script API, the host docs and the example scripts.</p>
<input type="password" name="key" placeholder="Docs key" autocomplete="current-password" autofocus>
${error ? '<p class="err">' + esc(error) + '</p>' : ''}<button class="btn accent">Sign in</button></form></body></html>`;
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
// A .zip (stored, no compression) of every document and a README for an agent: what each file is, and where to begin.
function zipOf(store) {
  const files = [];
  const readme = ['# VMX docs (offline copy)', '', 'Built ' + store.built + '. The same documents the vmx-docs MCP and the hosted site serve.', '',
    'For an AI agent writing VMX scripts: scripts are AngelScript (.as).',
    'Read guide/vmx-mcp.md first (how to connect and use the VMX MCP), then guide/script-writing.md (the method, the rules and the traps), then api/script-api.md (every function a script can call: what it does, how it fails, its limits).',
    'examples/ holds working scripts to copy from.', '', '## Files', ''].concat(store.docs.map((d) => '- ' + d.path + ': ' + d.title));
  files.push({ name: 'vmx-docs/README.md', data: Buffer.from(readme.join('\n') + '\n') });
  for (const d of store.docs) files.push({ name: 'vmx-docs/' + d.path, data: Buffer.from(d.text) });
  const parts = [], dir = [];
  let at = 0;
  const now = new Date(store.built || Date.now());
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = Buffer.from(f.name), crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(0, 8);
    local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12); local.writeUInt32LE(crc, 14); local.writeUInt32LE(f.data.length, 18); local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    parts.push(local, name, f.data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(0, 10);
    central.writeUInt16LE(time, 12); central.writeUInt16LE(date, 14); central.writeUInt32LE(crc, 16); central.writeUInt32LE(f.data.length, 20); central.writeUInt32LE(f.data.length, 24);
    central.writeUInt16LE(name.length, 28); central.writeUInt32LE(at, 42);
    dir.push(central, name);
    at += 30 + name.length + f.data.length;
  }
  const size = dir.reduce((n, b) => n + b.length, 0), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat(parts.concat(dir, [end]));
}

function sign(key, until) {
  return crypto.createHmac('sha256', key).update('vmx-docs-session:' + until).digest('hex');
}

function session(req, key) {
  const raw = String(req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [until, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!until || !mac || !(Number(until) > Date.now())) return false;
  const want = Buffer.from(sign(key, until)), got = Buffer.from(mac);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

function headers(extra) {
  return {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    ...(extra || {}),
  };
}

const failed = new Map();
function tooMany(ip) {
  const now = Date.now(), r = failed.get(ip);
  return r && now - r.at < 10 * 60000 && r.n >= 10;
}
function fail(ip) {
  const now = Date.now(), r = failed.get(ip) || { at: now, n: 0 };
  if (now - r.at > 10 * 60000) { r.at = now; r.n = 0; }
  r.n++;
  failed.set(ip, r);
  if (failed.size > 5000) failed.clear();
}

function form(body) {
  const out = {};
  for (const part of body.split('&')) {
    const [k, v] = part.split('=');
    if (k) out[decodeURIComponent(k.replace(/\+/g, ' '))] = decodeURIComponent((v || '').replace(/\+/g, ' '));
  }
  return out;
}

// Answers a browser request; false when the path is not the web's (the MCP endpoint, or nothing).
function serve(req, res, url, ctx) {
  const { key, store, search, ip } = ctx;
  const send = (code, html, extra) => { res.writeHead(code, headers(extra)); res.end(html); };
  const to = (where, extra) => { res.writeHead(303, { Location: BASE + where, 'Cache-Control': 'no-store', ...(extra || {}) }); res.end(); };
  const path = url.pathname.startsWith(BASE) ? url.pathname.slice(BASE.length) || '/' : url.pathname;
  if (path === '/mcp') return false;
  if (path === '/login' && req.method === 'POST') {
    if (tooMany(ip)) { send(429, loginPage('Too many wrong keys. Try again in 10 minutes.')); return true; }
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const given = Buffer.from(String(form(body).key || '').trim()), want = Buffer.from(key);
      if (!(given.length === want.length && crypto.timingSafeEqual(given, want))) { fail(ip); return send(401, loginPage('That key is not right.')); }
      const until = String(Date.now() + DAYS * 86400000);
      to('/', { 'Set-Cookie': `${COOKIE}=${until}.${sign(key, until)}; Path=${BASE}; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict` });
    });
    return true;
  }
  if (path === '/logout' && req.method === 'POST') { to('/', { 'Set-Cookie': `${COOKIE}=; Path=${BASE}; Max-Age=0; HttpOnly; Secure; SameSite=Strict` }); return true; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { send(405, 'GET only'); return true; }
  if (!session(req, key)) { send(path === '/' || path === '/login' ? 200 : 401, loginPage('')); return true; }
  if (path === '/' || path === '/login') {
    const list = (kind) => store.docs.filter((d) => d.kind === kind).map((d) => `<li><a href="${BASE}/doc/${d.path}">${esc(d.kind === 'example' ? d.path.split('/').pop() : d.title.split(':')[0])}</a><span class="n">${esc(d.kind === 'example' ? d.title.replace(/^Example script [^:]+:\s*/, '') : d.title.includes(':') ? d.title.slice(d.title.indexOf(':') + 1).trim() : d.title)}</span></li>`).join('');
    send(200, page('Docs', intro('', 'VMX docs - Overview', 'Everything needed to write scripts for the VMX MCP: how to connect it, how to write scripts well, the AngelScript script API, the script host and working example scripts. New here? Start with the VMX MCP guide, then Writing VMX scripts.'),
      `<article class="doc"><h2 id="guides">Guides</h2><ul class="list">${list('doc')}</ul><h2 id="api">API</h2><ul class="list">${list('api')}</ul><h2 id="example-scripts">Example scripts</h2><ul class="list">${list('example')}</ul></article>`, navOf(store, ''), '', [{ level: 2, text: 'Guides' }, { level: 2, text: 'API' }, { level: 2, text: 'Example scripts' }]));
    return true;
  }
  if (path === '/download') {
    const zip = zipOf(store);
    res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="vmx-docs.zip"', 'Content-Length': zip.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : zip);
    return true;
  }
  if (path.startsWith('/doc/')) {
    const want = decodeURIComponent(path.slice(5));
    const d = store.docs.find((x) => x.path === want);
    if (!d) { send(404, page('Not found', intro('', 'Not found', 'There is no such document.'), '', navOf(store, ''))); return true; }
    const kind = d.kind === 'example' ? 'Example script' : d.kind === 'api' ? 'Script API' : 'Guide';
    let head1 = d.title.split(':')[0], lead = d.title.includes(':') ? d.title.slice(d.title.indexOf(':') + 1).trim() : '', text = d.text;
    if (d.path.endsWith('.md')) {
      const m = text.match(/^\s*#\s+(.+)\n/);
      if (m) { head1 = m[1].replace(/[`*]/g, ''); text = text.slice(m.index + m[0].length); }
      lead = '';  // the doc's own first lines say it
    } else {
      head1 = d.path.split('/').pop();
      lead = d.title.replace(/^Example script [^:]+:\s*/, '');
    }
    const body = '<article class="doc">' + (d.path.endsWith('.md') ? markdown(text) : script(text)) + '</article>';
    send(200, page(head1, intro(kind, head1, lead), body, navOf(store, d.path), '', d.path.endsWith('.md') ? tocOf(text) : []));
    return true;
  }
  if (path === '/search') {
    const q = url.searchParams.get('q') || '';
    const hits = q.trim() ? search(q, 40) : [];
    const body = '<article class="doc">' + (!q.trim() ? '<p>Type a word in the search box.</p>' : !hits.length ? `<p>Nothing found for <b>${esc(q)}</b>.</p>` :
      hits.map((h) => `<div class="hit"><a href="${BASE}/doc/${h.path}#${slug(h.section)}">${esc(h.section)}</a><div class="where tiny">${esc(h.path)} · line ${h.line}</div><p>${esc(h.snippet)}</p></div>`).join('')) + '</article>';
    send(200, page('Search', intro('', 'Search results', q.trim() ? hits.length + ' result' + (hits.length === 1 ? '' : 's') + ' for “' + q + '”' : ''), body, navOf(store, ''), q));
    return true;
  }
  send(404, page('Not found', intro('', 'Not found', 'There is no such page.'), '', navOf(store, '')));
  return true;
}

module.exports = { serve, markdown, BASE };
