# Run the existing website + admin + Super Admin security tests without GitHub Actions.
# Uses disposable PGlite PostgreSQL for HTTP integration tests. Never uses production DB.
# Example: .\scripts\test-platform-local.ps1
[CmdletBinding()]
param([switch]$Quick)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$web=Join-Path $root 'apps\web'
$service=Join-Path $root 'services\api'
$sensitiveKeys=@('DATABASE_URL','BQ_DATABASE_NAME','PGHOST','PGDATABASE','PGUSER','PGPASSWORD','PGPORT','POSTGRES_URL','DIRECT_URL','NEON_DATABASE_URL')
$saved=@{}
function Run-Checked([string]$cmd,[string[]]$arguments) {
    & $cmd @arguments
    if($LASTEXITCODE -ne 0) { throw ('FAILED ({0}): {1} {2}' -f $LASTEXITCODE,$cmd,($arguments -join ' ')) }
}
try {
    if($env:OS -ne 'Windows_NT') { throw 'This helper is for Windows PowerShell.' }
    $npm=Get-Command npm.cmd -ErrorAction SilentlyContinue
    $node=Get-Command node.exe -ErrorAction SilentlyContinue
    if(-not $npm -or -not $node) { throw 'Node.js/npm not available. Install Node.js 22 LTS, reopen PowerShell and retry.' }
    # Fail closed if local environment files could point the app at real customer data.
    foreach($directory in @($root,$web,$service)){
        $unsafe=Get-ChildItem -Path $directory -Force -File -Filter '.env*' -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -ne '.env.example' }
        if($unsafe){ throw ('Remove/relocate .env and .env.local files before isolated tests from: ' + $directory) }
    }
    foreach($key in $sensitiveKeys) {
        $saved[$key]=[Environment]::GetEnvironmentVariable($key,'Process')
        [Environment]::SetEnvironmentVariable($key,$null,'Process')
    }
    Push-Location $root
    try {
        Write-Host '[BIR QADAM] Installing local test dependencies...'
        Run-Checked $npm.Source @('install','--no-audit','--no-fund')
        if($Quick) {
            Write-Host '[BIR QADAM] Running fast mobile/catalog/release contract tests...'
            foreach($test in @('test:mobile-parity','test:service-expansion','test:release-safety','test:admin-scope')) {
                Run-Checked $npm.Source @('run',$test,'-w','@birqadam/web')
            }
        }else{
            Write-Host '[BIR QADAM] Full Next.js build, mobile contract tests and isolated PostgreSQL HTTP admin tests...'
            Run-Checked $npm.Source @('run','build:web')
        }
        Write-Host 'PASS: Local tests finished without GitHub Actions or production database access.'
    } finally { Pop-Location }
} finally {
    foreach($key in $saved.Keys) { [Environment]::SetEnvironmentVariable($key,$saved[$key],'Process') }
}
