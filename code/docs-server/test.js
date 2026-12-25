'use strict';
// node test.js: the server on a free port with a test key, called over HTTP as an MCP client would.
const http = require('http');
const assert = require('assert');
process.env.VMX_DOCS_KEY = 'test-key-0123456789abcdefghijklmn';
const { handler } = require('./server');

function post(port, body, key, method) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? '' : JSON.stringify(body);
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
    if (key) headers.Authorization = 'Bearer ' + key;
    const req = http.request({ host: '127.0.0.1', port, path: '/mcp', method: method || 'POST', headers }, (res) => {
      let t = '';
      res.on('data', (c) => (t += c));
      res.on('end', () => resolve({ code: res.statusCode, body: t ? JSON.parse(t) : null }));
    });
    req.on('error', reject);
    req.end(data);
  });
}

(async () => {
  const srv = http.createServer(handler).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const port = srv.address().port, key = process.env.VMX_DOCS_KEY;
  let n = 0;
  const ok = (c, why) => { assert.ok(c, why); n++; };

  ok((await post(port, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })).code === 401, 'no key: 401');
  ok((await post(port, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, 'wrong-key-0123456789abcdefghijk')).code === 401, 'wrong key: 401');
  const init = await post(port, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, key);
  ok(init.code === 200 && init.body.result.serverInfo.name === 'vmx-docs' && init.body.result.protocolVersion === '2025-06-18', 'initialize');
  ok((await post(port, { jsonrpc: '2.0', method: 'notifications/initialized' }, key)).code === 202, 'a notification: 202');
  const list = await post(port, { jsonrpc: '2.0', id: 2, method: 'tools/list' }, key);
  ok(list.body.result.tools.map((t) => t.name).join() === 'list_docs,search_docs,read_doc,api_reference', 'four tools');
  const call = async (name, args) => (await post(port, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name, arguments: args } }, key)).body.result;
  const docs = await call('list_docs', {});
  ok(/guide\/vmx-mcp\.md/.test(docs.content[0].text) && /examples\/example\.as/.test(docs.content[0].text), 'list_docs names the guide and the scripts');
  const found = await call('search_docs', { query: 'write_field guarded checksum' });
  ok(/\d\. /.test(found.content[0].text), 'search finds something');
  const ref = await call('api_reference', { filter: 'read_' });
  ok(/read_u64/.test(ref.content[0].text) && !/draw_line/.test(ref.content[0].text), 'api filter');
  const guide = await call('read_doc', { path: 'guide/vmx-mcp.md', section: 'Connecting' });
  ok(/claude mcp add vmx/.test(guide.content[0].text), 'read a section');
  const script = await call('read_doc', { path: 'example.as', start_line: 1, max_lines: 20 });
  ok(/lines 1-20 of/.test(script.content[0].text), 'read a script by its name');
  const bad = await call('read_doc', { path: '../../etc/passwd' });
  ok(bad.isError, 'no path outside the bundle');
  ok((await post(port, { jsonrpc: '2.0', id: 4, method: 'nope' }, key)).body.error.code === -32601, 'unknown method');
  ok((await post(port, undefined, key, 'GET')).code === 405, 'GET: 405');
  for (const d of JSON.parse(require('fs').readFileSync(__dirname + '/docs/index.json', 'utf8')).docs)
    ok(!/C:\\Users\\|internal-only/i.test(require('fs').readFileSync(__dirname + '/docs/' + d.path, 'utf8')), 'no private path in ' + d.path);
  // the browser pages
  const get = (p, cookie, method, body) => new Promise((resolve, reject) => {
    const headers = cookie ? { Cookie: cookie } : {};
    if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    const req = http.request({ host: '127.0.0.1', port, path: p, method: method || 'GET', headers }, (res) => {
      let t = ''; res.on('data', (c) => (t += c)); res.on('end', () => resolve({ code: res.statusCode, body: t, headers: res.headers }));
    });
    req.on('error', reject); req.end(body || '');
  });
  let r = await get('/');
  ok(r.code === 200 && /Docs key/.test(r.body) && !/vmx-mcp\.md/.test(r.body), 'no cookie: the login page, no docs');
  ok((await get('/doc/guide/vmx-mcp.md')).code === 401, 'a doc without a cookie: 401');
  ok((await get('/login', null, 'POST', 'key=wrong')).code === 401, 'a wrong key: 401');
  r = await get('/login', null, 'POST', 'key=' + encodeURIComponent(key));
  const set = String(r.headers['set-cookie'] || '');
  ok(r.code === 303 && /HttpOnly/.test(set) && /Secure/.test(set) && /SameSite=Strict/.test(set) && !set.includes(key), 'the right key: a signed cookie that is not the key');
  const cookie = set.split(';')[0];
  r = await get('/', cookie);
  ok(r.code === 200 && /Example scripts/.test(r.body) && /example\.as/.test(r.body), 'the contents');
  r = await get('/doc/guide/vmx-mcp.md', cookie);
  ok(r.code === 200 && /<h1>VMX MCP<\/h1>/.test(r.body) && /On this page/.test(r.body) && /<table>/.test(r.body) && /<pre><code>/.test(r.body), 'a doc rendered');
  r = await get('/doc/examples/example.as', cookie);
  ok(r.code === 200 && /class="ln">1</.test(r.body), 'a script with line numbers');
  ok((await get('/doc/../server.js', cookie)).code === 404 && (await get('/doc/%2e%2e%2fserver.js', cookie)).code === 404, 'no path outside the index');
  r = await get('/search?q=write_field', cookie);
  ok(r.code === 200 && /class="hit"/.test(r.body), 'search');
  ok((await get('/', 'vmxdocs=' + (Date.now() + 1e6) + '.deadbeef')).body.includes('Docs key'), 'a forged cookie: the login page');
  ok((await get('/', 'vmxdocs=1.' + 'a'.repeat(64))).body.includes('Docs key'), 'an expired cookie: the login page');
  ok(/default-src 'none'/.test(String(r.headers['content-security-policy'])) && r.headers['x-frame-options'] === 'DENY', 'strict headers');
  ok((await get('/download')).code === 401, 'the download needs a sign-in');
  r = await new Promise((resolve) => http.get({ host: '127.0.0.1', port, path: '/download', headers: { Cookie: cookie } }, (res) => { const b = []; res.on('data', (c) => b.push(c)); res.on('end', () => resolve({ code: res.statusCode, headers: res.headers, body: Buffer.concat(b) })); }));
  ok(r.code === 200 && r.headers['content-type'] === 'application/zip' && r.body.readUInt32LE(0) === 0x04034b50 && r.body.includes('vmx-docs/README.md') && r.body.includes('vmx-docs/examples/example.as'), 'the download: a zip of every document');
  const { markdown } = require('./web');
  ok(!/<script>/.test(markdown('<script>alert(1)</script> and [x](javascript:alert(1))')) && !/javascript:/.test(markdown('[x](javascript:alert(1))')), 'page text cannot inject');
  srv.close();
  console.log(n + ' checks passed');
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
