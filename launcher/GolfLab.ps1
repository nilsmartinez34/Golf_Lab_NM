# Golf Lab NM : lanceur local.
# Sert le dossier du jeu sur http://localhost (cette machine uniquement) et ouvre le navigateur.
# Aucune connexion internet nécessaire. Compatible Windows PowerShell 5.1 et PS2EXE.
param([switch]$SansNavigateur)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$titre = 'Golf Lab NM'
$ports = 8130..8139   # le premier libre ; il doit rester stable, les scores sont liés à l'adresse
$signature = 'golf-lab-nm'
$base = if ($PSScriptRoot) { $PSScriptRoot } else { [AppDomain]::CurrentDomain.BaseDirectory }

# --- Logique, sans interface ---

function Find-GameFolder([string]$depart) {
    foreach ($dossier in @($depart, (Split-Path $depart.TrimEnd('\') -Parent))) {
        if ($dossier -and (Test-Path -LiteralPath (Join-Path $dossier 'index.html')) -and
            (Test-Path -LiteralPath (Join-Path $dossier 'src'))) {
            return [IO.Path]::GetFullPath($dossier)
        }
    }
    throw "Le fichier index.html du jeu est introuvable. GolfLab.exe doit rester dans le dossier du jeu."
}

function Assert-LocalFolder([string]$dossier) {
    if ($dossier.StartsWith('\\') -or $dossier -match '^[J-Zj-z]:') {
        throw "Le jeu se trouve sur un lecteur réseau. Copiez son dossier sur ce poste puis relancez."
    }
}

function Test-AlreadyRunning([int]$port) {
    try {
        $requete = [Net.WebRequest]::Create("http://localhost:$port/__etat")
        $requete.Timeout = 600
        $requete.Proxy = $null
        $reponse = $requete.GetResponse()
        $lecteur = New-Object IO.StreamReader($reponse.GetResponseStream())
        $texte = $lecteur.ReadToEnd()
        $reponse.Close()
        return $texte -eq $signature
    } catch { return $false }
}

function Start-Listener {
    foreach ($port in $ports) {
        $ecouteur = New-Object Net.HttpListener
        $ecouteur.Prefixes.Add("http://localhost:$port/")
        try {
            $ecouteur.Start()
            return @{ Ecouteur = $ecouteur; Port = $port }
        } catch {
            $ecouteur.Close()
            if (Test-AlreadyRunning $port) { return @{ Ecouteur = $null; Port = $port } }
        }
    }
    throw "Aucun port libre entre $($ports[0]) et $($ports[-1]). Fermez les autres serveurs locaux puis relancez."
}

$boucleServeur = {
    param($ecouteur, $racine, $signature, $etat)
    $types = @{
        '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
        '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
        '.png' = 'image/png'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'; '.md' = 'text/plain; charset=utf-8'
    }
    $prefixe = $racine.TrimEnd('\') + '\'
    while ($ecouteur.IsListening) {
        try { $contexte = $ecouteur.GetContext() } catch { break }
        $reponse = $contexte.Response
        try {
            $chemin = [Uri]::UnescapeDataString($contexte.Request.Url.AbsolutePath).TrimStart('/')
            $reponse.Headers['Cache-Control'] = 'no-cache'
            $octets = $null
            if ($contexte.Request.HttpMethod -notin 'GET', 'HEAD') {
                $reponse.StatusCode = 405
            } elseif ($chemin -eq '__etat') {
                $reponse.ContentType = 'text/plain'
                $octets = [Text.Encoding]::ASCII.GetBytes($signature)
            } else {
                if ($chemin -eq '' -or $chemin.EndsWith('/')) { $chemin += 'index.html' }
                $fichier = [IO.Path]::GetFullPath((Join-Path $racine $chemin))
                $type = $types[[IO.Path]::GetExtension($fichier).ToLowerInvariant()]
                # Jamais hors du dossier du jeu, ni dans un dossier caché (.git, .claude)
                $permis = $fichier.StartsWith($prefixe, 'OrdinalIgnoreCase') -and $chemin -notmatch '(^|[\\/])\.'
                if ($permis -and $type -and [IO.File]::Exists($fichier)) {
                    $reponse.ContentType = $type
                    $octets = [IO.File]::ReadAllBytes($fichier)
                } else {
                    $reponse.StatusCode = 404
                }
            }
            if ($octets) {
                $reponse.ContentLength64 = $octets.Length
                if ($contexte.Request.HttpMethod -eq 'GET') { $reponse.OutputStream.Write($octets, 0, $octets.Length) }
            }
            $etat.Requetes++
        } catch {
            $etat.Erreur = $_.Exception.Message
        } finally {
            try { $reponse.Close() } catch { }
        }
    }
}

function Write-Journal([string]$message) {
    try {
        $ligne = '{0:yyyy-MM-dd HH:mm:ss}  {1}' -f (Get-Date), $message
        [IO.File]::AppendAllText((Join-Path $base 'GolfLab.log'), $ligne + "`r`n", [Text.Encoding]::UTF8)
    } catch { }
}

function Show-Failure([string]$message) {
    Write-Journal $message
    $null = [System.Windows.Forms.MessageBox]::Show($message, $titre, 'OK', 'Error')
}

# --- Démarrage ---

try {
    $racine = Find-GameFolder $base
    Assert-LocalFolder $racine
    $serveur = Start-Listener
    if (-not $serveur.Ecouteur) {
        # Déjà lancé : on rouvre simplement le jeu
        if (-not $SansNavigateur) { $null = Start-Process "http://localhost:$($serveur.Port)/" }
        return
    }
} catch {
    Show-Failure $_.Exception.Message
    return
}

$adresse = "http://localhost:$($serveur.Port)/"
$etat = [hashtable]::Synchronized(@{ Requetes = 0; Erreur = $null })
$tache = [PowerShell]::Create()
$null = $tache.AddScript($boucleServeur.ToString()).AddArgument($serveur.Ecouteur).AddArgument($racine).AddArgument($signature).AddArgument($etat)
$null = $tache.BeginInvoke()

# --- Fenêtre ---

$vert = [Drawing.Color]::FromArgb(22, 61, 43)
$creme = [Drawing.Color]::FromArgb(246, 241, 226)

$dessin = [Drawing.Graphics]::FromHwnd([IntPtr]::Zero)
$echelle = $dessin.DpiX / 96
$dessin.Dispose()
function Get-Px([int]$valeur) { [int]($valeur * $script:echelle) }

$fenetre = New-Object System.Windows.Forms.Form
$fenetre.Text = $titre
$fenetre.AutoScaleMode = 'None'
$fenetre.Font = New-Object Drawing.Font('Segoe UI', 10)
$fenetre.StartPosition = 'CenterScreen'
$fenetre.ClientSize = New-Object Drawing.Size((Get-Px 440), (Get-Px 236))
$fenetre.MinimumSize = New-Object Drawing.Size((Get-Px 420), (Get-Px 270))
$fenetre.MaximizeBox = $false
$fenetre.BackColor = $creme
$fenetre.ForeColor = $vert
try { $fenetre.Icon = [Drawing.Icon]::ExtractAssociatedIcon([Diagnostics.Process]::GetCurrentProcess().MainModule.FileName) } catch { }

$grille = New-Object System.Windows.Forms.TableLayoutPanel
$grille.Dock = 'Fill'
$grille.Padding = New-Object System.Windows.Forms.Padding((Get-Px 24), (Get-Px 20), (Get-Px 24), (Get-Px 20))
$grille.ColumnCount = 1
$grille.RowCount = 4
$null = $grille.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))
$null = $grille.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))
$null = $grille.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('Percent', 100)))
$null = $grille.RowStyles.Add((New-Object System.Windows.Forms.RowStyle('AutoSize')))

$entete = New-Object System.Windows.Forms.Label
$entete.Text = 'Le jeu est prêt'
$entete.AutoSize = $true
$entete.Font = New-Object Drawing.Font('Segoe UI Semibold', 16)
$entete.Margin = New-Object System.Windows.Forms.Padding(0, 0, 0, 4)

$lien = New-Object System.Windows.Forms.LinkLabel
$lien.Text = $adresse
$lien.AutoSize = $true
$lien.LinkColor = $vert
$lien.Margin = New-Object System.Windows.Forms.Padding(0, 0, 0, 8)
$lien.TabIndex = 2

$info = New-Object System.Windows.Forms.Label
$info.Text = "Gardez cette fenêtre ouverte pendant la partie. Aucune connexion internet n'est utilisée."
$info.Dock = 'Fill'
$info.Margin = New-Object System.Windows.Forms.Padding(0)

$boutons = New-Object System.Windows.Forms.FlowLayoutPanel
$boutons.FlowDirection = 'RightToLeft'
$boutons.Dock = 'Fill'
$boutons.AutoSize = $true
$boutons.WrapContents = $false
$boutons.Margin = New-Object System.Windows.Forms.Padding(0, 12, 0, 0)

$jouer = New-Object System.Windows.Forms.Button
$jouer.Text = '&Ouvrir le jeu'
$jouer.AutoSize = $true
$jouer.Padding = New-Object System.Windows.Forms.Padding((Get-Px 12), (Get-Px 4), (Get-Px 12), (Get-Px 4))
$jouer.Margin = New-Object System.Windows.Forms.Padding((Get-Px 8), 0, 0, 0)
$jouer.FlatStyle = 'Flat'
$jouer.FlatAppearance.BorderSize = 0
$jouer.BackColor = $vert
$jouer.ForeColor = $creme
$jouer.TabIndex = 0

$quitter = New-Object System.Windows.Forms.Button
$quitter.Text = '&Arrêter et quitter'
$quitter.AutoSize = $true
$quitter.Padding = New-Object System.Windows.Forms.Padding((Get-Px 12), (Get-Px 4), (Get-Px 12), (Get-Px 4))
$quitter.Margin = New-Object System.Windows.Forms.Padding(0)
$quitter.FlatStyle = 'Flat'
$quitter.FlatAppearance.BorderColor = $vert
$quitter.TabIndex = 1

$boutons.Controls.AddRange(@($jouer, $quitter))
$grille.Controls.Add($entete, 0, 0)
$grille.Controls.Add($lien, 0, 1)
$grille.Controls.Add($info, 0, 2)
$grille.Controls.Add($boutons, 0, 3)
$fenetre.Controls.Add($grille)
$fenetre.AcceptButton = $jouer
$fenetre.CancelButton = $quitter

$ouvrir = {
    try { $null = Start-Process $adresse }
    catch { Show-Failure "Le navigateur ne s'est pas ouvert. Ouvrez-le vous-même à l'adresse $adresse" }
}
$jouer.Add_Click($ouvrir)
$lien.Add_LinkClicked($ouvrir)
$quitter.Add_Click({ $fenetre.Close() })

# Signale à l'écran un serveur arrêté ou une erreur de lecture
$veille = New-Object System.Windows.Forms.Timer
$veille.Interval = 1000
$veille.Add_Tick({
    if ($etat.Erreur) {
        Write-Journal $etat.Erreur
        $etat.Erreur = $null
    }
    if (-not $serveur.Ecouteur.IsListening) {
        $veille.Stop()
        $entete.Text = 'Le serveur est arrêté'
        $info.Text = 'Fermez cette fenêtre puis relancez GolfLab.exe.'
        $jouer.Enabled = $false
    }
})
$fenetre.Add_Shown({
    $veille.Start()
    if (-not $SansNavigateur) { & $ouvrir }
})

try {
    $null = $fenetre.ShowDialog()
} finally {
    $veille.Dispose()
    $serveur.Ecouteur.Close()
    $tache.Dispose()
    $fenetre.Dispose()
}
