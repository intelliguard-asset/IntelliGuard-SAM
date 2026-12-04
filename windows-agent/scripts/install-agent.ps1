param(
    [Parameter(Mandatory = $true)][string]$EnrollmentToken,
    [string]$ServerUrl = "https://demo.intelli-guard.me",
    [string]$BinaryPath = "$PSScriptRoot\IntelliGuard.WindowsAgent.exe",
    [string]$InstallDir = "C:\Program Files\IntelliGuard\Agent",
    [string]$DataDir = "C:\ProgramData\IntelliGuard\Agent"
)

$ErrorActionPreference = "Stop"

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw "Run install-agent.ps1 from an elevated Administrator PowerShell."
}

if (-not (Test-Path $BinaryPath)) {
    throw "Agent executable not found at $BinaryPath"
}

$serviceName = "IntelliGuardAgent"
$existing = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($existing) {
    Stop-Service -Name $serviceName -Force -ErrorAction SilentlyContinue
    sc.exe delete $serviceName | Out-Null
    Start-Sleep -Seconds 2
}

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
New-Item -ItemType Directory -Force -Path "$DataDir\bundle" | Out-Null

# Lock ProgramData\IntelliGuard\Agent to SYSTEM and Administrators only.
icacls $DataDir /inheritance:r /grant:r "SYSTEM:(OI)(CI)F" "Administrators:(OI)(CI)F" | Out-Null

$targetExe = Join-Path $InstallDir "IntelliGuard.WindowsAgent.exe"
Copy-Item -Force $BinaryPath $targetExe

$appsettings = Join-Path (Split-Path $BinaryPath -Parent) "appsettings.json"
if (Test-Path $appsettings) {
    Copy-Item -Force $appsettings (Join-Path $InstallDir "appsettings.json")
}

& $targetExe --enroll --server $ServerUrl --token $EnrollmentToken
if ($LASTEXITCODE -ne 0) {
    throw "Agent enrollment failed with exit code $LASTEXITCODE"
}

sc.exe create $serviceName binPath= "`"$targetExe`"" start= delayed-auto | Out-Null
sc.exe failure $serviceName reset= 86400 actions= restart/5000/restart/10000/restart/30000 | Out-Null

# Pin single-file native extraction inside the ACL-locked directory rather than %TEMP%.
reg.exe add "HKLM\SYSTEM\CurrentControlSet\Services\$serviceName" /v Environment /t REG_MULTI_SZ /d "DOTNET_BUNDLE_EXTRACT_BASE_DIR=$DataDir\bundle" /f | Out-Null

Start-Service -Name $serviceName
Write-Host "IntelliGuardAgent installed, enrolled, and started."
