$ErrorActionPreference = 'Stop'

$projectRoot = [System.IO.Path]::GetFullPath('C:\Users\andre\OneDrive\Documents\KD-Solutions\Site KD-Solutions')
$archiveRoot = [System.IO.Path]::GetFullPath('C:\Users\andre\OneDrive\Documents\KD-Solutions\Arquivo KD-Solutions\2026-08-09-organizacao-site')
$archiveParent = [System.IO.Path]::GetFullPath('C:\Users\andre\OneDrive\Documents\KD-Solutions\Arquivo KD-Solutions')

if (-not (Test-Path -LiteralPath $projectRoot -PathType Container)) {
    throw "Projeto não encontrado: $projectRoot"
}
if (-not $archiveRoot.StartsWith($archiveParent + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Destino fora da pasta de arquivo permitida: $archiveRoot"
}

$moves = @(
    @{ Source = 'output'; Destination = 'materiais-redes-sociais' },
    @{ Source = 'security-backup'; Destination = 'seguranca-notebook' },
    @{ Source = '.agents'; Destination = 'metadados-locais\.agents' },
    @{ Source = '.git'; Destination = 'metadados-locais\.git-vazio' }
)

foreach ($move in $moves) {
    $source = [System.IO.Path]::GetFullPath((Join-Path $projectRoot $move.Source))
    $destination = [System.IO.Path]::GetFullPath((Join-Path $archiveRoot $move.Destination))

    if (-not $source.StartsWith($projectRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Origem fora do projeto: $source"
    }
    if (-not $destination.StartsWith($archiveRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Destino fora do arquivo: $destination"
    }
    if (-not (Test-Path -LiteralPath $source)) { continue }
    if (Test-Path -LiteralPath $destination) {
        throw "O destino já existe; nada foi sobrescrito: $destination"
    }

    $destinationParent = Split-Path -Parent $destination
    New-Item -ItemType Directory -Force -Path $destinationParent | Out-Null
    Move-Item -LiteralPath $source -Destination $destination
    Write-Output "MOVED=$source -> $destination"
}

$manifest = @(
    "Organização concluída: $(Get-Date -Format o)",
    "Projeto preservado: $projectRoot",
    "Itens externos arquivados em: $archiveRoot",
    '',
    'Nada foi excluído. Para desfazer, mova cada pasta de volta ao nome original.'
)
$manifest | Set-Content -LiteralPath (Join-Path $archiveRoot 'LEIA-ME-ORGANIZACAO.txt') -Encoding UTF8

Write-Output "ARCHIVE=$archiveRoot"
