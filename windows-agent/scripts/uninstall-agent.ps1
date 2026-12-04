param(
    [string]$InstallDir = "C:\Program Files\IntelliGuard\Agent",
    [string]$DataDir = "C:\ProgramData\IntelliGuard\Agent"
)

$ErrorActionPreference = "Stop"

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw "Run uninstall-agent.ps1 from an elevated Administrator PowerShell."
}

$serviceName = "IntelliGuardAgent"
$existing = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($existing) {
    Stop-Service -Name $serviceName -Force -ErrorAction SilentlyContinue
    sc.exe delete $serviceName | Out-Null
    Start-Sleep -Seconds 2
}

if (Test-Path $InstallDir) {
    Remove-Item -Recurse -Force $InstallDir
}

if (Test-Path $DataDir) {
    Remove-Item -Recurse -Force $DataDir
}

Write-Host "IntelliGuardAgent uninstalled."
