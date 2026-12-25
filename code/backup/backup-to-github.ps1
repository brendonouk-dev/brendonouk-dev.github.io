# Backs up project folders into private GitHub repositories, with a secret scan before every upload.
#
#   .\backup-to-github.ps1                 copy the latest files in, report sizes and secrets (no upload)
#   .\backup-to-github.ps1 -Push           same, then commit and push every repo that is clean
#   .\backup-to-github.ps1 -Only notes     just the repos named
#
# The source folders are only read, never changed. The repos live next to this script.
# backup.json lists them: { "owner": "<github user>", "repos": { "<repo>": ["<folder>", ...] } }
param([switch]$Push, [string[]]$Only)

$ErrorActionPreference = 'Continue'
$here   = $PSScriptRoot
$config = Get-Content -Raw (Join-Path $here 'backup.json') | ConvertFrom-Json

# Never copied: build output, caches, binaries, databases, backups and anything that holds a secret.
$skipDirs  = '.git','build','out','dist','cache','logs','node_modules','target','bin','obj','.vs','__pycache__','.venv','venv'
$skipFiles = '*.exe','*.dll','*.sys','*.pdb','*.obj','*.lib','*.zip','*.7z','*.dmp','*.i64','*.id0','*.id1','*.id2','*.nam','*.til',
             '*.db','*.db-journal','*.sqlite','*.pyc','*.bak','*.bak_*','*.orig',
             '.env','.env.*','*.pem','*.key','*.pfx','*.ppk','*.crt','*.cer','KEY.txt','.gitignore'
$maxBytes  = 25MB
$textExt   = '^\.(md|txt|json|cfg|ini|toml|yml|yaml|js|ts|py|ps1|sh|html|css|rs|c|cpp|h|hpp|cs)$'

# Token shapes that must never leave the machine: Discord bot tokens, GitHub tokens, Anthropic and OpenAI keys,
# AWS access keys, private keys, Discord webhooks, Slack tokens, Stripe keys.
$secretPat = '[MNO][A-Za-z0-9_-]{23,25}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,45}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}' +
             '|sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{40,}|\bAKIA[0-9A-Z]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----' +
             '|api/webhooks/\d+/[A-Za-z0-9_-]{30,}|xox[baprs]-[A-Za-z0-9-]{20,}|\b[sr]k_(live|test)_[0-9a-zA-Z]{20,}'

function Copy-Folder($src, $dst) {
  if (-not (Test-Path -LiteralPath $src)) { return "missing: $src" }
  robocopy $src $dst /MIR /XD $skipDirs /XF $skipFiles /MAX:$maxBytes /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { return "copy failed ($LASTEXITCODE): $src" }
}

function Find-Secrets($dir) {
  Get-ChildItem -LiteralPath $dir -Recurse -File -Force | Where-Object { $_.FullName -notmatch '\\\.git\\' -and $_.Extension -match $textExt } |
    Select-String -Pattern $secretPat -List | ForEach-Object { $_.Path.Substring($dir.Length + 1) }
}

$names = @($config.repos.PSObject.Properties.Name | Where-Object { -not $Only -or $Only -contains $_ })
$report = foreach ($name in $names) {
  $repo = Join-Path $here $name
  New-Item -ItemType Directory -Force $repo | Out-Null
  $notes = @(foreach ($src in $config.repos.$name) { Copy-Folder $src (Join-Path $repo (Split-Path $src -Leaf)) }) | Where-Object { $_ }
  $files = @(Get-ChildItem -LiteralPath $repo -Recurse -File -Force | Where-Object { $_.FullName -notmatch '\\\.git\\' })
  $leaks = @(Find-Secrets $repo)
  [pscustomobject]@{ repo = $name; files = $files.Count; mb = [math]::Round((($files | Measure-Object Length -Sum).Sum / 1MB), 1)
                     secrets = ($leaks -join ', '); notes = ($notes -join '; ') }
}
$report | Format-Table -AutoSize | Out-String -Width 200

if (-not $Push) { 'Copy only. Re-run with -Push to upload.'; return }

foreach ($r in $report) {
  if ($r.secrets) { '{0,-20} NOT pushed: possible secret in {1}' -f $r.repo, $r.secrets; continue }
  $repo = Join-Path $here $r.repo
  if (-not (Test-Path (Join-Path $repo '.git'))) { git -C $repo init -q -b main }
  git -C $repo add -A
  if (git -C $repo status --porcelain) { git -C $repo commit -q -m "Backup $(Get-Date -Format 'yyyy-MM-dd HH:mm')" }
  if (git -C $repo remote) { git -C $repo push -q origin main 2>&1 | Out-Null; $ok = $LASTEXITCODE -eq 0 }
  else { gh repo create "$($config.owner)/$($r.repo)" --private --source $repo --remote origin --push 2>&1 | Out-Null; $ok = $LASTEXITCODE -eq 0 }
  '{0,-20} {1}' -f $r.repo, $(if ($ok) { 'pushed (private)' } else { 'push failed' })
}
