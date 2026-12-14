param([switch]$NoBrowser, [int]$Port = 0, [switch]$BossTest, [ValidateRange(1,20)][int]$BossStage = 1, [switch]$AnimationTest, [switch]$EnemyAnimationTest, [ValidateSet('weapons','traps','weather')][string]$CombatTest, [switch]$MapTest)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Index = Join-Path $Root 'index.html'
if (-not (Test-Path -LiteralPath $Index)) {
  $Index = Join-Path $Root 'BYTESWARM.html'
}
if (-not (Test-Path -LiteralPath $Index)) {
  throw 'Keep the launcher inside the extracted Byte Swarm folder.'
}

$Mime = @{
  '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8'
  '.json'='application/json; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.svg'='image/svg+xml'
  '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.gif'='image/gif'
  '.ico'='image/x-icon'; '.mp3'='audio/mpeg'; '.ogg'='audio/ogg'; '.wav'='audio/wav'; '.woff'='font/woff'
  '.woff2'='font/woff2'; '.ttf'='font/ttf'; '.webmanifest'='application/manifest+json'; '.txt'='text/plain; charset=utf-8'
}

$Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$Listener.Start()
$Port = ([System.Net.IPEndPoint]$Listener.LocalEndpoint).Port
$Url = "http://127.0.0.1:$Port/"
if ($BossTest) { $Url += "?boss-test=$BossStage" }
if ($AnimationTest) { $Url = "http://127.0.0.1:$Port/?animation-test=1" }
if ($EnemyAnimationTest) { $Url = "http://127.0.0.1:$Port/?enemy-animation-test=1" }
if ($CombatTest) { $Url = "http://127.0.0.1:$Port/?combat-test=$CombatTest" }
if ($MapTest) { $Url = "http://127.0.0.1:$Port/?map-test=1" }
$Host.UI.RawUI.WindowTitle = 'Byte Swarm Offline Server - close when finished'
if ($BossTest) { $Host.UI.RawUI.WindowTitle = 'Byte Swarm Boss Test - close when finished' }
if ($EnemyAnimationTest) { $Host.UI.RawUI.WindowTitle = 'Byte Swarm Enemy Animation Test - close when finished' }
Clear-Host
Write-Host 'BYTE SWARM OFFLINE SERVER' -ForegroundColor Cyan
if ($BossTest) {
  Write-Host 'LOCAL BOSS TEST ARENA | BOSSES 1-20 | IMMORTAL PLAYER' -ForegroundColor Magenta
  Write-Host 'Use the arena controls to change boss, reset, or exit.'
}
if ($EnemyAnimationTest) {
  Write-Host 'LOCAL ENEMY ANIMATION TEST | STAGES 1-20 | KITTY JUDGMENT PREVIEW' -ForegroundColor Magenta
  Write-Host 'Use the lab controls to scrub all six enemy frames, bosses, facing, and replay kitty judgment.'
}
Write-Host "Game address: $Url"
Write-Host ''
Write-Host 'KEEP THIS WINDOW OPEN WHILE PLAYING.' -ForegroundColor Yellow
Write-Host 'Close this window when you are finished.' -ForegroundColor Yellow
Write-Host ''
if (-not $NoBrowser) { Start-Process $Url }

try {
  while ($true) {
    if (-not $Listener.Pending()) { Start-Sleep -Milliseconds 100; continue }
    $Client = $Listener.AcceptTcpClient()
    $Client.ReceiveTimeout = 2000
    $Client.SendTimeout = 5000
    try {
      $Stream = $Client.GetStream()
      $Reader = [System.IO.StreamReader]::new($Stream, [Text.Encoding]::ASCII, $false, 1024, $true)
      $Request = $Reader.ReadLine()
      while ($Reader.ReadLine()) {}
      if ($Request -notmatch '^(GET|HEAD)\s+([^\s?]+)') { continue }
      $Method = $Matches[1]
      $RequestPath = [Uri]::UnescapeDataString($Matches[2]).TrimStart('/')
      if (-not $RequestPath) { $RequestPath = Split-Path -Leaf $Index }
      $Candidate = [IO.Path]::GetFullPath((Join-Path $Root ($RequestPath -replace '/', [IO.Path]::DirectorySeparatorChar)))
      $RootPrefix = [IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'
      if (-not $Candidate.StartsWith($RootPrefix, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $Candidate -PathType Leaf)) {
        $Header = "HTTP/1.1 404 Not Found`r`nContent-Length: 0`r`nConnection: close`r`n`r`n"
        $Bytes = [Text.Encoding]::ASCII.GetBytes($Header); $Stream.Write($Bytes, 0, $Bytes.Length); continue
      }
      $Body = [IO.File]::ReadAllBytes($Candidate)
      $Ext = [IO.Path]::GetExtension($Candidate).ToLowerInvariant()
      $ContentType = if ($Mime.ContainsKey($Ext)) { $Mime[$Ext] } else { 'application/octet-stream' }
      $Header = "HTTP/1.1 200 OK`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
      $HeaderBytes = [Text.Encoding]::ASCII.GetBytes($Header)
      $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
      if ($Method -eq 'GET') { $Stream.Write($Body, 0, $Body.Length) }
    } catch [System.IO.IOException] {
      # Navigations and media probing routinely cancel requests. One abandoned
      # socket must never take down the local server for the reloaded page.
    } catch [System.ObjectDisposedException] {
      # The browser closed this connection while the response was being sent.
    } catch {
      Write-Warning "Ignored local request failure: $($_.Exception.Message)"
    } finally {
      $Client.Dispose()
    }
  }
} finally {
  $Listener.Stop()
}
