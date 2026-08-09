$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http

$baseUrl = 'https://kdsolutionsweb.com.br'
$projectRoot = Split-Path -Parent $PSScriptRoot
$paths = @(
    '/index.html',
    '/assets/css/styles.css',
    '/assets/js/main.js',
    '/robots.txt',
    '/sitemap.xml'
)

function Get-Sha256([byte[]]$bytes) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}

$client = New-Object System.Net.Http.HttpClient
$client.DefaultRequestHeaders.UserAgent.ParseAdd('KD-Solutions-local-verification/1.0')

try {
    foreach ($relative in $paths) {
        $urlPath = if ($relative -eq '/index.html') { '/' } else { $relative }
        $remote = $client.GetByteArrayAsync($baseUrl + $urlPath).GetAwaiter().GetResult()
        $localPath = Join-Path $projectRoot ($relative.TrimStart('/').Replace('/', '\'))
        $local = [System.IO.File]::ReadAllBytes($localPath)
        $remoteHash = Get-Sha256 $remote
        $localHash = Get-Sha256 $local
        [pscustomobject]@{
            Path = $relative
            Same = ($remoteHash -eq $localHash)
            LocalBytes = $local.Length
            RemoteBytes = $remote.Length
            LocalSha256 = $localHash
            RemoteSha256 = $remoteHash
        }
    }
} finally {
    $client.Dispose()
}
