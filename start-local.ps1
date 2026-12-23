param(
    [switch]$Restart
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $root '.env'

function Stop-Tree([int]$ProcessId) {
    $prev = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & taskkill.exe /T /F /PID $ProcessId *> $null
    } catch {
    } finally {
        $ErrorActionPreference = $prev
    }
}

$busy = Get-NetTCPConnection -LocalPort 8000, 5173 -State Listen -ErrorAction SilentlyContinue |
    Select-Object -Property LocalPort, OwningProcess -Unique

if ($busy) {
    if ($Restart) {
        $busy | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
            Stop-Tree $_
        }
        Start-Sleep -Milliseconds 500
    } else {
        Write-Host 'Ports 8000 or 5173 are already in use:' -ForegroundColor Red
        foreach ($b in $busy) {
            Write-Host "  Port $($b.LocalPort) -> PID $($b.OwningProcess)" -ForegroundColor Yellow
        }
        Write-Host 'Close the existing terminals, or run: .\start-local.ps1 -Restart' -ForegroundColor Cyan
        exit 1
    }
}

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith('#')) { return }
        $idx = $line.IndexOf('=')
        if ($idx -lt 1) { return }
        $name = $line.Substring(0, $idx).Trim()
        $val = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
        if ($val -ne '') {
            [Environment]::SetEnvironmentVariable($name, $val, 'Process')
        }
    }
}

$py = Join-Path $root 'backend\venv\Scripts\python.exe'
if (-not (Test-Path $py)) {
    throw "Backend virtualenv not found at $py"
}

$procs = @()
try {
    Write-Host 'Starting LifePilot backend on http://127.0.0.1:8000 ...' -ForegroundColor Cyan
    $procs += Start-Process -FilePath $py -ArgumentList '-m', 'uvicorn', 'main:app', '--reload' `
        -WorkingDirectory (Join-Path $root 'backend') -NoNewWindow -PassThru

    if ($env:VAPID_PRIVATE_KEY -and $env:VAPID_SUBJECT) {
        Write-Host 'Starting LifePilot notification worker ...' -ForegroundColor Cyan
        $procs += Start-Process -FilePath $py -ArgumentList 'worker.py' `
            -WorkingDirectory (Join-Path $root 'backend') -NoNewWindow -PassThru
    } else {
        Write-Host 'Skipping notification worker (set VAPID_SUBJECT in .env to enable).' -ForegroundColor Yellow
    }

    Write-Host 'Starting LifePilot frontend on http://localhost:5173 ...' -ForegroundColor Cyan
    Push-Location (Join-Path $root 'frontend')
    try {
        npm run dev
    } finally {
        Pop-Location
    }
} finally {
    foreach ($p in $procs) {
        if ($p -and -not $p.HasExited) {
            Stop-Tree $p.Id
        }
    }
}
