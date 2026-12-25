(function () {
  var P = function (id, name) { return { href: "projects.html#p-" + id, name: name }; };
  var D = function (file, cap) { return { src: "assets/" + file, cap: cap }; };
  var TECH = {
    "IDA Pro": { lead: "My main tool for taking apart compiled x64 code with no source or symbols.",
      use: ["Found the XOR checksum, tamper flag and batch counter behind a commercial application's integrity check.", "Found camera and character classes in an engine with no SDK by following their virtual tables.", "Rebuilt readable C++ from more than 200 functions of machine code.", "Connected IDA to AI assistants through an MCP server, so analysis can be scripted and asked about."],
      where: [P("integrity-check-re", "Integrity-check RE"), P("rainbow-six-siege", "Rainbow Six Siege"), P("commercial-software-re", "Commercial software RE"), P("planetside-2", "PlanetSide 2")],
      pics: [D("integrity.svg", "The integrity check I worked out in IDA, and the safe four-step change"), D("game-script.svg", "Offsets found in IDA feed every game script")] },
    "Rust": { lead: "The language of my hypervisor and the small helpers around it.",
      use: ["Wrote the type-1 hypervisor's VM-exit handlers and its own page-table walk in Rust.", "Built a Rust helper for the overlay that bakes the menu's icon sheets."],
      where: [P("type-1-hypervisor", "Type-1 hypervisor")],
      pics: [D("hypervisor.svg", "Where the Rust hypervisor sits: under Windows, on Intel VT-x")] },
    "C++": { lead: "Native code where speed and control matter.",
      use: ["The AngelScript script host: embeds the engine and exposes a small, permission-checked memory API.", "The PCIe memory acquisition tool, with a Direct3D 11 and Dear ImGui interface.", "The Windows client that collects data for the real-time web map.", "Readable C++ rebuilt from reverse-engineered machine code."],
      where: [P("type-1-hypervisor", "Type-1 hypervisor"), P("pcie-memory-acquisition", "PCIe memory acquisition"), P("real-time-web-map", "Real-time web map"), P("commercial-software-re", "Commercial software RE")],
      pics: [D("dma.svg", "The PCIe memory tool, written in C++"), D("hypervisor.svg", "The script host and hypervisor")] },
    "Python": { lead: "Servers and tooling, mostly with the standard library only.",
      use: ["The account and licensing server: scrypt passwords, TOTP two-factor login, rate limits, signed Stripe webhooks.", "The MCP server that lets AI assistants drive the hypervisor's memory tools.", "Checks for the knowledge vault that rebuild its index and verify every cross-reference.", "A self-hosted market data scanner with a web dashboard."],
      where: [P("hardened-platform", "Hardened platform"), P("type-1-hypervisor", "Type-1 hypervisor"), P("knowledge-vault", "Knowledge vault"), P("market-scanner", "Market scanner")],
      pics: [D("hardening.svg", "The platform the Python account server runs in")] },
    "JavaScript": { lead: "Browser apps and this site.",
      use: ["The web map's 2D and 3D views, drawn live in the browser from a relay feed.", "The docs site's pages, search and its hand-built zip download.", "This portfolio, its landing page and the binary name, with no framework."],
      where: [P("real-time-web-map", "Real-time web map"), P("arc-raiders", "Arc Raiders"), P("docs-and-mcp-server", "Docs and MCP server")],
      pics: [D("shots/webmap-3d.jpg", "The 3D web map in a browser (demo room, simulated players)"), D("webmap.svg", "How the web map's data reaches the browser")] },
    "Intel VT-x": { lead: "The CPU virtualization my hypervisor is built on.",
      use: ["Runs Windows as a guest and takes control on chosen VM exits.", "Brings every CPU core up under the hypervisor.", "Audited against the ways anti-tamper software detects virtualization."],
      where: [P("type-1-hypervisor", "Type-1 hypervisor")],
      pics: [D("hypervisor.svg", "Hardware, hypervisor, Windows and the analysis tools")] },
    "AngelScript": { lead: "The scripting language of my hypervisor's script host.",
      use: ["Game scripts run as AngelScript in a sandbox: they can only call the host's memory, drawing and guarded-write API.", "Wrote the PlanetSide 2 and Age of Empires IV scripts in it.", "Documented every function, limit and error code for other script writers."],
      where: [P("planetside-2", "PlanetSide 2"), P("age-of-empires-iv", "Age of Empires IV"), P("type-1-hypervisor", "Type-1 hypervisor")],
      pics: [D("shots/docs-api.png", "The script API reference I wrote"), D("game-script.svg", "What a script does at start-up and every frame")] },
    "x64 assembly": { lead: "Reading compiled code instruction by instruction.",
      use: ["Read and annotated disassembly in IDA Pro to find how protected values are checked.", "Followed virtual-table calls to find engine classes with no symbols."],
      where: [P("integrity-check-re", "Integrity-check RE"), P("commercial-software-re", "Commercial software RE")],
      pics: [D("integrity.svg", "What the disassembly revealed")] },
    "Node.js": { lead: "Small, dependency-free servers.",
      use: ["The docs and MCP server: standard library only, constant-time key checks, signed cookies and 35 tests.", "Command-line tools that batch-process images, build icon sets and validate files."],
      where: [P("docs-and-mcp-server", "Docs and MCP server")],
      pics: [D("shots/docs-code.png", "Docs server code: signed cookies and strict headers"), D("docs-server.svg", "Its request flow")] },
    "Ghidra": { lead: "Reverse engineering before I moved to IDA Pro.",
      use: ["Early analysis of game engines and their data layouts, before I switched to IDA Pro."],
      where: [P("commercial-software-re", "Commercial software RE")],
      pics: [D("game-script.svg", "Where the findings end up")] },
    "Linux": { lead: "The Ubuntu servers I run myself.",
      use: ["About 25 systemd services, each on 127.0.0.1 only, behind Caddy.", "Deploys that stamp files with content hashes and check every file after upload.", "Secrets kept in environment files, never in code or backups."],
      where: [P("hardened-platform", "Hardened platform"), P("docs-and-mcp-server", "Docs and MCP server")],
      pics: [D("hardening.svg", "The server layout")] },
    "Caddy": { lead: "The web server in front of everything.",
      use: ["TLS, routing by path and security headers for every site.", "A Content Security Policy that allows inline scripts only by their hash."],
      where: [P("hardened-platform", "Hardened platform")],
      pics: [D("hardening.svg", "Caddy in front of the local-only services")] },
    "SQLite": { lead: "Embedded databases for my own services.",
      use: ["Accounts, licences and orders for the platform, never committed to git.", "Collected data for the market scanner."],
      where: [P("hardened-platform", "Hardened platform"), P("market-scanner", "Market scanner")],
      pics: [D("hardening.svg", "Where the database sits")] },
    "C#": { lead: "Server code on .NET.",
      use: ["The relay servers behind the web map run on ASP.NET Core as systemd services."],
      where: [P("real-time-web-map", "Real-time web map")],
      pics: [D("webmap.svg", "The relay between client and browsers")] },
    "PowerShell": { lead: "Automation on Windows.",
      use: ["A backup pipeline to private GitHub repos that refuses to push anything with a token or key in it."],
      where: [P("secure-backup-pipeline", "Secure backup pipeline")],
      pics: [D("shots/backup-code.png", "The exclude lists and secret patterns"), D("backup.svg", "The pipeline")] },
    "Direct3D 11": { lead: "GPU rendering for native tools.",
      use: ["The PCIe tool's interface and its GPU visibility check against the 3D map."],
      where: [P("pcie-memory-acquisition", "PCIe memory acquisition")],
      pics: [D("dma.svg", "The PCIe tool")] },
    "HLSL": { lead: "Shaders for GPU work.",
      use: ["Skinning and material shaders for the mesh overlay: the game's own meshes posed by its live skeleton."],
      where: [P("marvel-rivals", "Marvel Rivals"), P("battlefield-6", "Battlefield 6"), P("wardogs", "Wardogs")],
      pics: [D("mesh-overlay.svg", "From game files to a skinned mesh on the GPU")] },
    "MCP": { lead: "The protocol that lets AI assistants use tools.",
      use: ["An MCP server for the hypervisor: memory reads, scans, disassembly, modules and threads.", "A key-protected docs server that answers from my own documentation.", "The knowledge vault, so assistants answer from verified docs."],
      where: [P("type-1-hypervisor", "Type-1 hypervisor"), P("docs-and-mcp-server", "Docs and MCP server"), P("knowledge-vault", "Knowledge vault")],
      pics: [D("docs-server.svg", "The docs MCP server"), D("hypervisor.svg", "The hypervisor's tool server")] },
    "Git": { lead: "Version control and backups.",
      use: ["Every project in private repositories, backed up with a secret scan before each push.", "This site is a public repository served by GitHub Pages."],
      where: [P("secure-backup-pipeline", "Secure backup pipeline")],
      pics: [D("backup.svg", "The backup pipeline")] },
    "Certified Nursing Assistant": { lead: "California certified, working with residents since September 2024.",
      use: ["Direct resident care: bathing, dressing, feeding and mobility support.", "Vital signs, accurate care documentation, HIPAA and infection control.", "Fall and pressure-injury prevention, and communication with families and the care team."],
      where: [], pics: [] }
  };

  var box = document.createElement("div");
  box.className = "tech-modal";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.hidden = true;
  box.innerHTML = '<div class="tm-panel"><button class="tm-close" aria-label="Close">×</button><div class="tm-body"></div></div>';
  document.body.appendChild(box);
  var body = box.querySelector(".tm-body"), last = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function open(name, tile) {
    var t = TECH[name]; if (!t) return;
    last = tile;
    var cat = tile.querySelector(".cat"), ico = tile.querySelector(".ico");
    body.innerHTML =
      '<div class="tm-head">' + (ico ? '<span class="ico">' + ico.innerHTML + "</span>" : "") + "<div><h2>" + esc(name) + "</h2>" + (cat ? '<span class="k">' + esc(cat.textContent) + "</span>" : "") + "</div></div>" +
      '<p class="tm-lead">' + esc(t.lead) + "</p>" +
      '<p class="label">what I used it for</p><ul>' + t.use.map(function (u) { return "<li>" + esc(u) + "</li>"; }).join("") + "</ul>" +
      (t.where.length ? '<p class="label">where</p><div class="tm-where">' + t.where.map(function (w) { return '<a href="' + w.href + '">' + esc(w.name) + " →</a>"; }).join("") + "</div>" : "") +
      (t.pics.length ? '<p class="label">pictures</p><div class="tm-pics">' + t.pics.map(function (p) { return '<figure><a href="' + p.src + '" target="_blank" rel="noopener"><img src="' + p.src + '" alt="' + esc(p.cap) + '"></a><figcaption>' + esc(p.cap) + "</figcaption></figure>"; }).join("") + "</div>" : "");
    box.hidden = false;
    document.body.classList.add("tm-on");
    box.querySelector(".tm-close").focus();
  }
  function close() { box.hidden = true; document.body.classList.remove("tm-on"); if (last) last.focus(); }
  box.addEventListener("click", function (e) { if (e.target === box || e.target.closest(".tm-close")) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
  document.querySelectorAll(".stack .tile").forEach(function (tile) {
    var h = tile.querySelector("h3"); if (!h || !TECH[h.textContent]) return;
    tile.tabIndex = 0;
    tile.setAttribute("role", "button");
    tile.classList.add("clickable");
    tile.addEventListener("click", function () { open(h.textContent, tile); });
    tile.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(h.textContent, tile); } });
  });
})();
