# Windows local preview APK: no GitHub Actions, EAS account, cloud payment or bank card.
# Example: .\scripts\build-android-local.ps1 -StagingUrl "https://public-qa-host.example.com"
# Prerequisites only: .\scripts\build-android-local.ps1 -CheckOnly
# UI preview without any server: .\scripts\build-android-local.ps1 -OfflinePreview
[CmdletBinding()]
param(
    [string]$StagingUrl = "",
    [switch]$CheckOnly,
    [switch]$OfflinePreview
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$mobile = Join-Path $root 'apps\mobile'
$envBackup = @{
    EXPO_PUBLIC_BIR_QADAM_WEB_URL = [Environment]::GetEnvironmentVariable('EXPO_PUBLIC_BIR_QADAM_WEB_URL', 'Process')
    EXPO_PUBLIC_BIR_QADAM_STAFF_URL = [Environment]::GetEnvironmentVariable('EXPO_PUBLIC_BIR_QADAM_STAFF_URL', 'Process')
    ANDROID_HOME = [Environment]::GetEnvironmentVariable('ANDROID_HOME', 'Process')
    ANDROID_SDK_ROOT = [Environment]::GetEnvironmentVariable('ANDROID_SDK_ROOT', 'Process')
    NODE_ENV = [Environment]::GetEnvironmentVariable('NODE_ENV', 'Process')
}
function Require-Executable([string]$name, [string]$hint) {
    $command = Get-Command $name -ErrorAction SilentlyContinue
    if (-not $command) { throw "Missing $name. $hint" }
    return $command.Source
}
function Invoke-Checked([string]$executable, [string[]]$arguments) {
    & $executable @arguments
    if ($LASTEXITCODE -ne 0) {
        throw ('Command failed with exit code {0}: {1} {2}' -f $LASTEXITCODE,$executable,($arguments -join ' '))
    }
}
function Find-AndroidSdk {
    $candidates = @()
    foreach ($candidate in @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, $(if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }))) {
        if ($candidate -and (Test-Path $candidate -PathType Container)) {
            $candidates += $candidate
        }
    }
    if ($candidates.Count -eq 0) {
        throw 'Android SDK missing. Install Android Studio > SDK Manager (SDK Platform, Build-Tools, Platform-Tools).'
    }
    $sdk = $candidates[0]
    $platforms = Join-Path $sdk 'platforms'
    $buildTools = Join-Path $sdk 'build-tools'
    if (-not (Test-Path (Join-Path $platforms 'android-36')) -or -not (Test-Path $buildTools) -or
        -not (Get-ChildItem $platforms -Directory -ErrorAction SilentlyContinue) -or
        -not (Get-ChildItem $buildTools -Directory -ErrorAction SilentlyContinue)) {
        throw 'Android SDK is incomplete. Install Android SDK Platform 36 (Android 16) and Android SDK Build-Tools in Android Studio.'
    }
    return (Resolve-Path $sdk).Path
}
try {
    Write-Host '[BIR QADAM] Checking Windows prerequisites...'
    if ($env:OS -ne 'Windows_NT') { throw 'This helper runs on Windows; build directly with Expo/Gradle on Linux/macOS.' }
    $node = Require-Executable 'node.exe' 'Install Node.js 22 LTS and restart PowerShell.'
    $npm = Require-Executable 'npm.cmd' 'Install Node.js/npm and restart PowerShell.'
    $npx = Require-Executable 'npx.cmd' 'Install Node.js/npm and restart PowerShell.'
    $java = Require-Executable 'java.exe' 'Install JDK 17 and set JAVA_HOME.'
    $nodeVersion = (& $node --version).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'Node.js could not start.' }
    $major = [int]($nodeVersion -replace '^v(\d+).*$', '$1')
    if ($major -lt 22) { throw "Node $nodeVersion is too old. Use Node.js 22 LTS or later." }
    if (-not $env:JAVA_HOME -or -not (Test-Path $env:JAVA_HOME)) {
        throw 'Set JAVA_HOME to the installed JDK 17 directory (not its bin folder).'
    }
    $jdkRelease = Join-Path $env:JAVA_HOME 'release'
    if (-not (Test-Path $jdkRelease) -or -not ((Get-Content $jdkRelease -Raw) -match 'JAVA_VERSION="17([."]|$)')) {
        throw 'JAVA_HOME must point to JDK 17 (check JAVA_HOME\release).'
    }
    $sdk = Find-AndroidSdk
    $env:ANDROID_HOME = $sdk
    $env:ANDROID_SDK_ROOT = $sdk
    Write-Host "Node: $nodeVersion"
    Write-Host 'JDK: 17'
    Write-Host "Android SDK: $sdk"
    if ($CheckOnly) {
        Write-Host 'PASS: prerequisites installed. No files were built or modified.'
        return
    }
    # Expo automatically loads .env files. Do not let local production URLs
    # override an offline preview or leak into a distributable APK.
    foreach ($directory in @($root, $mobile)) {
        $unsafe = @(Get-ChildItem -Path $directory -Force -File -Filter '.env*' -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -ne '.env.example' })
        if ($unsafe.Count -gt 0) {
            throw ('Do not bundle local .env credentials. Use a clean test clone without .env files in: ' + $directory)
        }
    }
    if ($OfflinePreview -and -not [string]::IsNullOrWhiteSpace($StagingUrl)) {
        throw 'Choose either OfflinePreview (no remote data) or StagingUrl (safe public synthetic QA site), not both.'
    }
    if ($OfflinePreview) {
        # The Expo app already supports a deliberate unconfigured/empty state.
        # No remote URL is embedded; all provider, offers and classifieds requests remain disabled.
        $env:EXPO_PUBLIC_BIR_QADAM_WEB_URL = ''
        $env:EXPO_PUBLIC_BIR_QADAM_STAFF_URL = ''
        Write-Host '[BIR QADAM] OFFLINE UI PREVIEW: no partner data, administrator sign-in or remote catalogue.'
    } else {
        if ([string]::IsNullOrWhiteSpace($StagingUrl)) {
            throw 'Use -OfflinePreview for UI-only APK, or -StagingUrl with a public synthetic-data HTTPS endpoint.'
        }
        $StagingUrl = $StagingUrl.Trim().TrimEnd('/')
        $env:EXPO_PUBLIC_BIR_QADAM_WEB_URL = $StagingUrl
        $env:EXPO_PUBLIC_BIR_QADAM_STAFF_URL = $StagingUrl
    }
    Push-Location $root
    try {
        Write-Host '[BIR QADAM] Installing workspace dependencies...'
        Invoke-Checked $npm @('install','--no-audit','--no-fund')
        Push-Location $mobile
        try {
            if (-not $OfflinePreview) {
                Write-Host '[BIR QADAM] Checking safe public staging API...'
                Invoke-Checked $node @('scripts/verify-staging-url.mjs')
            }
            # Use the SAME Expo CLI embed mode as Gradle's
            # :app:createBundleReleaseJsAndAssets. A generic "expo export"
            # can pass while Expo SDK 54's Windows monorepo embed still fails.
            $preflight = Join-Path $mobile '.expo\bq-android-preflight'
            New-Item -ItemType Directory -Force -Path $preflight | Out-Null
            Write-Host '[BIR QADAM] Checking Android embedded JavaScript bundle with Metro...'
            Invoke-Checked $npx @('--no-install','expo','export:embed','--platform','android','--dev','false','--entry-file','index.js','--bundle-output',(Join-Path $preflight 'index.android.bundle'),'--assets-dest',$preflight)
            Write-Host '[BIR QADAM] Generating Android project...'
            Invoke-Checked $npx @('--no-install','expo','prebuild','--platform','android','--no-install')
            $gradle = Join-Path $mobile 'android\gradlew.bat'
            if (-not (Test-Path $gradle -PathType Leaf)) {
                throw 'Expo prebuild did not create the Gradle wrapper.'
            }
            Push-Location (Join-Path $mobile 'android')
            try {
                $env:NODE_ENV = 'production'
                Write-Host '[BIR QADAM] Building offline-installable preview APK...'
                Invoke-Checked $gradle @(':app:assembleRelease','-PreactNativeArchitectures=arm64-v8a,x86_64','--no-daemon')
            } finally { Pop-Location }
        } finally { Pop-Location }
        $apk = Join-Path $mobile 'android\app\build\outputs\apk\release\app-release.apk'
        if (-not (Test-Path $apk -PathType Leaf)) {
            throw 'Gradle did not produce app-release.apk. Inspect android/app/build/outputs/apk.'
        }
        $output = Join-Path $root 'dist'
        New-Item -ItemType Directory -Force -Path $output | Out-Null
        $manifest = Get-Content (Join-Path $mobile 'app.json') -Raw | ConvertFrom-Json
        $version = [string]$manifest.expo.version
        if ($version -notmatch '^[0-9]+[.][0-9]+[.][0-9]+$') { throw 'Invalid Expo version in app.json' }
        $destination = Join-Path $output ("bir-qadam-client-v" + $version + "-preview.apk")
        Copy-Item -Path $apk -Destination $destination -Force
        $checksum = (Get-FileHash -Path $destination -Algorithm SHA256).Hash
        Write-Host "PASS: Test APK: $destination"
        Write-Host "SHA256: $checksum"
        Write-Host 'Internal device testing only. Store signing, verified OTP, and order/payment launch are separate gates.'
    } finally { Pop-Location }
} finally {
    foreach ($key in $envBackup.Keys) {
        [Environment]::SetEnvironmentVariable($key, $envBackup[$key], 'Process')
    }
}
) { throw 'Invalid Expo version in app.json' }
        $destination = Join-Path $output ("bir-qadam-client-v" + $version + "-preview.apk")
        Copy-Item -Path $apk -Destination $destination -Force
        $checksum = (Get-FileHash -Path $destination -Algorithm SHA256).Hash
        Write-Host "PASS: Test APK: $destination"
        Write-Host "SHA256: $checksum"
        Write-Host 'Internal device testing only. Store signing, verified OTP, and order/payment launch are separate gates.'
    } finally { Pop-Location }
} finally {
    foreach ($key in $envBackup.Keys) {
        [Environment]::SetEnvironmentVariable($key, $envBackup[$key], 'Process')
    }
}
