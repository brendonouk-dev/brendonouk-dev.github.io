# Secure backup to GitHub

A PowerShell script that backs up project folders into **private** GitHub repositories and refuses to upload anything that looks like a secret.

## How it keeps secrets out

1. **Never copied:** `.env` files, private keys and certificates (`.pem`, `.key`, `.pfx`), databases, build output, binaries, debugger databases and backup copies are excluded by name before anything is copied.
2. **Size cap:** files over 25 MB are skipped, so a stray dump or asset can't be pushed by accident.
3. **Secret scan:** every text file is checked for real token shapes (GitHub, Discord, Slack, Stripe, AWS, Anthropic and OpenAI keys, private-key headers, webhook URLs). A repo with a hit is not pushed, and the file is named in the report.
4. **Dry run by default:** without `-Push` it only copies and reports. Nothing leaves the machine until you have read the report.
5. **Private only:** new repositories are created with `--private`.

## Use

```powershell
copy backup.example.json backup.json   # then list your folders
.\backup-to-github.ps1                 # copy and report
.\backup-to-github.ps1 -Push           # upload the clean repos
```

Needs Git, the GitHub CLI (`gh auth login`) and Windows PowerShell 5.1 or later.
