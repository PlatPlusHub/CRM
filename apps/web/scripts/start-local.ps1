# One-click local CRM, started by apps/web/start-local.cmd. Local only: no hosted database, no production key.
# 1. Docker, started and awaited (bounded) when it is not running.
# 2. The project's local Supabase stack, through the pinned CLI (root devDependency). When a default port of
#    supabase/config.toml (54320-54329) sits in a Windows excluded port range, the stack runs on 55320-55329 instead.
# 3. The app's dependencies and its .env.local, through the app's own `npm run env:local`.
# 4. The demo world, seeded through `npm run seed:local` only when the demo accounts cannot sign in with the saved
#    password: a reseed resets every enrolled authenticator. The password lives outside the repository, in
#    %LOCALAPPDATA%\ORVION\crm-demo-password.txt.
# 5. The app on http://127.0.0.1:3000 (reused when it already answers); the browser opens when it is ready.
$ErrorActionPreference = 'Stop'
$web = Split-Path $PSScriptRoot -Parent
$root = Split-Path (Split-Path $web -Parent) -Parent
$app = 'http://127.0.0.1:3000'
$pwFile = Join-Path $env:LOCALAPPDATA 'ORVION\crm-demo-password.txt'
function Say([string]$m) { Write-Host "[$(Get-Date -Format HH:mm:ss)] $m" }
function Fail([string]$m) { Write-Host "STOPPED: $m" -ForegroundColor Red; exit 1 }

if (!(Test-Path (Join-Path $root 'supabase\config.toml'))) { Fail "no supabase\config.toml in $root" }
foreach ($t in 'docker', 'npm') { if (!(Get-Command $t -ErrorAction SilentlyContinue)) { Fail "$t is not on PATH" } }

# Windows can reserve the stack's default ports (Hyper-V, WSL); netsh lists the reserved ranges.
$blocked = $false
foreach ($line in (& netsh int ipv4 show excludedportrange protocol=tcp 2>$null)) {
    if ($line -match '^\s*(\d+)\s+(\d+)') {
        if ([int]$Matches[1] -le 54329 -and [int]$Matches[2] -ge 54320) { $blocked = $true }
    }
}
if ($blocked) {
    $env:SUPABASE_API_PORT = '55321'; $env:SUPABASE_DB_PORT = '55322'; $env:SUPABASE_DB_SHADOW_PORT = '55320'
    $env:SUPABASE_DB_POOLER_PORT = '55329'; $env:SUPABASE_STUDIO_PORT = '55323'; $env:SUPABASE_INBUCKET_PORT = '55324'
    $env:SUPABASE_ANALYTICS_PORT = '55327'; $env:SUPABASE_LOCAL_SMTP_PORT = '55324'
    Say 'Windows reserves the default stack ports here, so the stack uses 55320-55329.'
}
$studio = if ($blocked) { 55323 } else { 54323 }
$mail = if ($blocked) { 55324 } else { 54324 }

# 1. Docker (bounded wait: 3 minutes)
& docker info *> $null
if ($LASTEXITCODE) {
    $dd = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
    if (!(Test-Path $dd)) { Fail 'Docker is not running and Docker Desktop is not installed' }
    Say 'Starting Docker Desktop...'; Start-Process $dd
    $until = (Get-Date).AddMinutes(3)
    do { Start-Sleep 5; & docker info *> $null } while ($LASTEXITCODE -and (Get-Date) -lt $until)
    if ($LASTEXITCODE) { Fail 'Docker did not become ready in 3 minutes' }
}

# 2. The local Supabase stack, through the pinned CLI
Push-Location $root
try {
    # supabase 3.x ships the CLI as one Node script; scripts/local-stack.mjs runs the same one.
    $cli = Join-Path $root 'node_modules\supabase\dist\supabase.js'
    if (!(Test-Path $cli)) { Say 'Installing the pinned Supabase CLI (npm ci)...'; & npm ci; if ($LASTEXITCODE) { Fail 'npm ci failed in the repository root' } }
    & node $cli status -o json *> $null
    if ($LASTEXITCODE) {
        Say 'Starting the local Supabase stack (the first time can take several minutes)...'
        & node $cli start
        if ($LASTEXITCODE) { Fail 'supabase start failed (see above)' }
    } else { Say 'The local Supabase stack is running.' }
} finally { Pop-Location }

# 3. The app's dependencies and its .env.local
Push-Location $web
try {
    if (!(Test-Path 'node_modules\.bin\next.cmd')) { Say 'Installing app dependencies (npm ci)...'; & npm ci; if ($LASTEXITCODE) { Fail 'npm ci failed' } }
    & npm run --silent env:local; if ($LASTEXITCODE) { Fail 'npm run env:local failed' }
    $envText = Get-Content '.env.local' -Raw
    $api = [regex]::Match($envText, '(?m)^SUPABASE_URL=(.+)$').Groups[1].Value.Trim()
    $key = [regex]::Match($envText, '(?m)^SUPABASE_PUBLISHABLE_KEY=(.+)$').Groups[1].Value.Trim()

    # 4. The demo world: reseed only when a demo account cannot sign in with the saved password
    if (!(Test-Path $pwFile)) {
        New-Item -ItemType Directory -Force (Split-Path $pwFile) | Out-Null
        $b = [byte[]]::new(12); [Security.Cryptography.RandomNumberGenerator]::Fill($b)
        [IO.File]::WriteAllText($pwFile, [Convert]::ToBase64String($b).TrimEnd('=').Replace('+', '-').Replace('/', '_'))
    }
    $pw = (Get-Content $pwFile -Raw).Trim()
    $ready = $true
    foreach ($who in 'owner@fe1.test', 'seller@fe3.test', 'marketer@fe4.test') {
        try {
            Invoke-RestMethod -Method Post -Uri "$api/auth/v1/token?grant_type=password" -Headers @{ apikey = $key } `
                -ContentType 'application/json' -Body (@{ email = $who; password = $pw } | ConvertTo-Json) | Out-Null
        } catch { $ready = $false }
    }
    if ($ready) { Say 'The demo accounts are ready (no reseed; enrolled authenticators are kept).' }
    else {
        Say 'Seeding the local demo world...'
        $env:FE1_DEMO_PASSWORD = $pw
        & npm run --silent seed:local; $rc = $LASTEXITCODE
        Remove-Item Env:FE1_DEMO_PASSWORD
        if ($rc) { Fail 'npm run seed:local failed' }
    }
    Write-Host ''
    Write-Host "  App:      $app" -ForegroundColor Cyan
    Write-Host "  Password: $pw   (every demo account; saved in $pwFile)" -ForegroundColor Cyan
    Write-Host '  Accounts (TOTP: enrols an authenticator app at first sign-in):'
    Write-Host '    Nile Travel   owner@fe1.test (owner, TOTP)   employee@fe1.test (employee)'
    Write-Host '    Delta Tours   other@fe1.test (employee)'
    Write-Host '    Sinai Trips   seller@fe3.test (employee)   manager@fe3.test (department manager)'
    Write-Host '                  marketer@fe4.test (CEO, TOTP)   merger@fe4.test (CEO, TOTP)   leaver@fe4.test (employee)'
    Write-Host "  Studio:   http://127.0.0.1:$studio   Mail: http://127.0.0.1:$mail"
    Write-Host ''

    # 5. The app: reuse one already serving, else run it here and open the browser when it answers
    $up = $false; try { Invoke-WebRequest "$app/" -TimeoutSec 3 -MaximumRedirection 0 -SkipHttpErrorCheck | Out-Null; $up = $true } catch {}
    if ($up) { Say 'The app is already running.'; Start-Process $app; exit 0 }
    Start-Job -ArgumentList $app {
        param($u); $until = (Get-Date).AddMinutes(3)
        while ((Get-Date) -lt $until) { try { Invoke-WebRequest "$u/" -TimeoutSec 5 -MaximumRedirection 0 -SkipHttpErrorCheck | Out-Null; Start-Process $u; return } catch { Start-Sleep 2 } }
    } | Out-Null
    Say 'Starting the app (the browser opens when it answers; close this window to stop it)...'
    & npm run dev -- --hostname 127.0.0.1 --port 3000
} finally { Pop-Location }
