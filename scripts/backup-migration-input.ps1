param([string]$InputPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$backupRoot = Join-Path $env:LOCALAPPDATA 'SponSierra\migration-backups'
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls.exe $backupRoot /inheritance:r /grant:r "${identity}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict backup permissions' }
$inputJson = if($InputPath) { [IO.File]::ReadAllText($InputPath) } else { [Console]::In.ReadLine() }
if (-not $inputJson) { throw 'No backup input received' }
$bytes = [Text.Encoding]::UTF8.GetBytes($inputJson)
$encrypted = [Security.Cryptography.ProtectedData]::Protect($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
$backupFile = Join-Path $backupRoot ((Get-Date -Format 'yyyyMMdd-HHmmss-fff') + '-source-export.dpapi')
[IO.File]::WriteAllBytes($backupFile,$encrypted)
$restored = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($backupFile),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
$before = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes))
$after = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($restored))
if ($before -ne $after) { throw 'Backup verification failed' }
if ($InputPath) { Remove-Item -LiteralPath $InputPath }
[Console]::WriteLine((@{path=$backupFile;sha256=$before;verified=$true;bytes=$bytes.Length} | ConvertTo-Json -Compress))
