# Compile GolfLab.ps1 en GolfLab.exe, à la racine du projet.
# Prérequis : module PS2EXE (Install-Module ps2exe -Scope CurrentUser).
$ErrorActionPreference = 'Stop'
$projet = Split-Path $PSScriptRoot -Parent
$source = Join-Path $PSScriptRoot 'GolfLab.ps1'
$sortie = Join-Path $projet 'GolfLab.exe'
$icone = Join-Path $PSScriptRoot 'GolfLab.ico'

if (-not (Get-Module -ListAvailable ps2exe)) {
    throw 'Le module PS2EXE est absent. Installez-le avec : Install-Module ps2exe -Scope CurrentUser'
}

# Icône Windows à partir de ico.png
Add-Type -AssemblyName System.Drawing
$image = [Drawing.Image]::FromFile((Join-Path $projet 'ico.png'))
$pngs = foreach ($taille in 16, 32, 48, 256) {
    $reduite = New-Object Drawing.Bitmap($taille, $taille)
    $dessin = [Drawing.Graphics]::FromImage($reduite)
    $dessin.InterpolationMode = 'HighQualityBicubic'
    $dessin.DrawImage($image, 0, 0, $taille, $taille)
    $flux = New-Object IO.MemoryStream
    $reduite.Save($flux, [Drawing.Imaging.ImageFormat]::Png)
    $dessin.Dispose(); $reduite.Dispose()
    @{ Taille = $taille; Octets = $flux.ToArray() }
}
$image.Dispose()
$ecrit = New-Object IO.BinaryWriter([IO.File]::Create($icone))
$ecrit.Write([uint16]0); $ecrit.Write([uint16]1); $ecrit.Write([uint16]$pngs.Count)
$position = 6 + 16 * $pngs.Count
foreach ($png in $pngs) {
    $cote = [byte]($png.Taille % 256)
    $ecrit.Write($cote); $ecrit.Write($cote); $ecrit.Write([byte]0); $ecrit.Write([byte]0)
    $ecrit.Write([uint16]1); $ecrit.Write([uint16]32)
    $ecrit.Write([uint32]$png.Octets.Length); $ecrit.Write([uint32]$position)
    $position += $png.Octets.Length
}
foreach ($png in $pngs) { $ecrit.Write([byte[]]$png.Octets) }
$ecrit.Close()

Import-Module ps2exe
Invoke-ps2exe -inputFile $source -outputFile $sortie -iconFile $icone -noConsole -STA -DPIAware -noOutput `
    -title 'Golf Lab NM' -product 'Golf Lab NM' -version '1.0.0.0'
if (-not (Test-Path $sortie)) { throw "La compilation n'a pas produit GolfLab.exe." }
Write-Host "Prêt : $sortie"
