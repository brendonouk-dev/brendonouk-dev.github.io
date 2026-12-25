# Key-protected docs and MCP server

A documentation website and an AI tool server (Model Context Protocol) in one Node.js process, with **no third-party packages**: everything below is the Node standard library.

| File | What it does |
|---|---|
| `server.js` | HTTP server, the MCP endpoint (JSON-RPC 2.0 over HTTP) and its four tools: list, search, read, API reference |
| `web.js` | The browser pages: login, contents, search, a small safe Markdown renderer, and a zip download built by hand (with CRC-32) |
| `test.js` | 35 end-to-end checks against a running server |

## Security choices

- **No dependencies**, so there is no supply chain to audit or patch.
- **API access** takes a bearer key, compared in constant time (`crypto.timingSafeEqual`). The server will not start without a key of 24 characters or more.
- **Browser sign-in** sets a cookie that is an expiry time plus an HMAC-SHA256 signature, never the key itself. It is `HttpOnly`, `Secure` and `SameSite=Strict`, and expires after 30 days. Forged or expired cookies fall back to the login page (tested).
- **Brute-force limit** on failed logins, per IP address.
- **Strict headers:** `Content-Security-Policy: default-src 'none'` with only what each page needs, `X-Frame-Options: DENY`, `nosniff`, no referrer.
- **No path traversal:** documents are served only by name from an index built at start-up, so `../` and encoded tricks return 404 (tested).
- **Injection-safe rendering:** the Markdown renderer escapes HTML and drops `javascript:` links (tested).
- **Runs behind a reverse proxy** on `127.0.0.1` as a systemd service, with the key in an environment file outside the code.

## Run

```sh
VMX_DOCS_KEY=$(openssl rand -hex 24) node server.js
```

The documents themselves are private and not included here, so `test.js` needs a docs bundle to run against.
