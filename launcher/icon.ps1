# Dessine ico.png (512 px) : une balle blanche et sa trace, au-dessus du green.
# Modifiez les formes ci-dessous (même syntaxe que les chemins SVG), puis relancez ce script.
param([string]$Sortie = (Join-Path (Split-Path $PSScriptRoot -Parent) 'ico.png'))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationCore, WindowsBase

function New-Color([string]$hex) { [Windows.Media.ColorConverter]::ConvertFromString($hex) }
function New-Solid([string]$hex) { New-Object Windows.Media.SolidColorBrush (New-Color $hex) }
function New-Gradient([string[]]$stops, [double[]]$axis) {
    $g = New-Object Windows.Media.LinearGradientBrush
    $g.StartPoint = New-Object Windows.Point $axis[0], $axis[1]
    $g.EndPoint = New-Object Windows.Point $axis[2], $axis[3]
    for ($i = 0; $i -lt $stops.Count; $i++) {
        $g.GradientStops.Add((New-Object Windows.Media.GradientStop (New-Color $stops[$i]), ($i / ($stops.Count - 1))))
    }
    $g
}
function New-Shape([string]$path) { [Windows.Media.Geometry]::Parse($path) }
function New-Point([double]$x, [double]$y) { New-Object Windows.Point $x, $y }

$visuel = New-Object Windows.Media.DrawingVisual
$d = $visuel.RenderOpen()
$cadre = New-Object Windows.Rect 0, 0, 512, 512
$d.PushClip((New-Object Windows.Media.RectangleGeometry $cadre, 112, 112))

# Fond émaillé, puis green tondu en bandes
$d.DrawRectangle((New-Gradient '#1b6249', '#0b3225' 0, 0, 0, 1), $null, $cadre)
$d.DrawGeometry((New-Solid '#5d9a4c'), $null, (New-Shape 'M0,404 C150,352 350,346 512,392 L512,512 L0,512 Z'))
$d.DrawGeometry((New-Solid '#86b85c'), $null, (New-Shape 'M0,404 C150,352 350,346 512,392 L512,424 C350,384 150,392 0,446 Z'))

# Trace de la balle : fine et rouge au départ, large et jaune à l'arrivée
$trace = New-Gradient '#e2432a', '#f2c230', '#ffe08a' 0, 1, 1, 0
$d.DrawGeometry($trace, $null, (New-Shape 'M62,446 C84,300 150,180 262,96 L356,238 C240,268 134,330 74,450 A7,7 0 0 1 62,446 Z'))

# Balle
$balle = New-Point 336 178
$d.DrawEllipse((New-Solid '#38082a1c'), $null, (New-Point 336 188), 122, 122)
$volume = New-Object Windows.Media.RadialGradientBrush
$volume.GradientOrigin = New-Point 0.34 0.3
$volume.Center = New-Point 0.42 0.4
$volume.RadiusX = 0.72; $volume.RadiusY = 0.72
$volume.GradientStops.Add((New-Object Windows.Media.GradientStop (New-Color '#ffffff'), 0.35))
$volume.GradientStops.Add((New-Object Windows.Media.GradientStop (New-Color '#c3d3ca'), 1))
$d.DrawEllipse($volume, $null, $balle, 118, 118)

# Alvéoles en quinconce, aplaties vers le bord comme sur une sphère
$creux = New-Solid '#30335a48'
for ($ligne = -3; $ligne -le 3; $ligne++) {
    for ($col = -3; $col -le 3; $col++) {
        $x = ($col + 0.5 * ([Math]::Abs($ligne) % 2)) * 36
        $y = $ligne * 31
        $r = [Math]::Sqrt($x * $x + $y * $y) / 118
        if ($r -gt 0.86) { continue }
        $taille = 10.5 * (1 - 0.35 * $r * $r)
        $d.DrawEllipse($creux, $null, (New-Point (336 + $x) (178 + $y)), $taille, $taille)
    }
}
$d.Pop()
$d.Close()

$image = New-Object Windows.Media.Imaging.RenderTargetBitmap 512, 512, 96, 96, ([Windows.Media.PixelFormats]::Pbgra32)
$image.Render($visuel)
$png = New-Object Windows.Media.Imaging.PngBitmapEncoder
$png.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($image))
$flux = [IO.File]::Create($Sortie)
try { $png.Save($flux) } finally { $flux.Close() }
Write-Host "Icône dessinée : $Sortie"
