# Windows zamanlanmis gorevi: resmi listeleri okur, okunabileni GitHub'a gonderir.
# Yalnizca gorev icin ayrilmis kopyada calistir; kopyadaki yerel degisiklikleri siler.
# Turkce karakter yok: Windows PowerShell 5.1 BOM'suz dosyada bozuyor.
$kok = Split-Path $PSScriptRoot -Parent
if (-not (Test-Path (Join-Path $kok '.git\gorev-kopyasi'))) { Write-Output 'Bu klasor gorev kopyasi degil.'; exit 2 }
Set-Location $kok
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$env:GIT_TERMINAL_PROMPT = '0'
$gunluk = Join-Path $kok '.git\gorev.log'
function Write-Gunluk($m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Out-File $gunluk -Append -Encoding utf8 }

Write-Gunluk 'basladi'
git fetch -q origin main
if ($LASTEXITCODE -ne 0) { Write-Gunluk 'HATA: GitHub okunamadi'; exit 1 }
git reset -q --hard origin/main
if ($LASTEXITCODE -ne 0) { Write-Gunluk 'HATA: kopya yenilenemedi'; exit 1 }

[Console]::OutputEncoding = [Text.Encoding]::UTF8
node guncelle/guncelle.js | ForEach-Object { Write-Gunluk $_ }

git add site/durum.json site/durum-palandoken.json
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Gunluk 'yeni liste yok'; exit 0 }
git commit -q -m 'Pist listesi yenilendi'
git push -q origin HEAD:main
if ($LASTEXITCODE -ne 0) {
  git pull -q --rebase origin main
  if ($LASTEXITCODE -eq 0) { git push -q origin HEAD:main }
}
if ($LASTEXITCODE -ne 0) { Write-Gunluk 'HATA: gonderilemedi'; exit 1 }
Write-Gunluk 'gonderildi'
