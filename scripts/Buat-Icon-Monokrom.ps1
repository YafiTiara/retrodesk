Add-Type -AssemblyName System.Drawing

$iconDir = "D:\07_PERSONAL_ORGANISASI_&_MEDIA\RetroDesk\icons"
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null

function Save-PngAsIco {
    param(
        [System.Drawing.Bitmap]$Bitmap,
        [string]$OutPath
    )
    $msPng = New-Object System.IO.MemoryStream
    $Bitmap.Save($msPng, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngBytes = $msPng.ToArray()
    $msPng.Dispose()

    $fs = [System.IO.File]::Open($OutPath, [System.IO.FileMode]::Create)
    $bw = New-Object System.IO.BinaryWriter($fs)
    # ICONDIR header
    $bw.Write([uint16]0)   # Reserved
    $bw.Write([uint16]1)   # Type: 1 = ICO
    $bw.Write([uint16]1)   # Count: 1 image
    # ICONDIRENTRY
    $bw.Write([byte]64)    # Width
    $bw.Write([byte]64)    # Height
    $bw.Write([byte]0)     # Color count
    $bw.Write([byte]0)     # Reserved
    $bw.Write([uint16]1)   # Color planes
    $bw.Write([uint16]32)  # Bits per pixel
    $bw.Write([uint32]$pngBytes.Length)
    $bw.Write([uint32]22)  # Offset = 6 + 16
    # PNG payload
    $bw.Write($pngBytes)
    $bw.Close()
    $fs.Close()
}

function New-RetroBadgeIcon {
    param(
        [string]$Name,
        [scriptblock]$DrawGlyph
    )
    $bmp = New-Object System.Drawing.Bitmap 64, 64
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)

    $ink = [System.Drawing.Color]::FromArgb(24, 24, 24)
    $paper = [System.Drawing.Color]::FromArgb(250, 249, 246)
    $ash = [System.Drawing.Color]::FromArgb(215, 212, 205)

    $shadowBrush = New-Object System.Drawing.SolidBrush($ink)
    $paperBrush = New-Object System.Drawing.SolidBrush($paper)
    $ashBrush = New-Object System.Drawing.SolidBrush($ash)
    $pen = New-Object System.Drawing.Pen($ink, 3.0)
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

    # Hard offset shadow + rounded retro tile
    $g.FillRectangle($shadowBrush, 10, 10, 48, 48)
    $g.FillRectangle($paperBrush, 6, 6, 48, 48)
    $g.DrawRectangle($pen, 6, 6, 48, 48)

    & $DrawGlyph $g $ink $paper $ash $shadowBrush $paperBrush $ashBrush $pen

    $g.Dispose()
    $outFile = Join-Path $iconDir "$Name.ico"
    Save-PngAsIco -Bitmap $bmp -OutPath $outFile
    $bmp.Dispose()
    Write-Output "Generated icon: $outFile"
}

# 1. Skripsi (Book / Thesis)
New-RetroBadgeIcon "skripsi" {
    param($g,$ink,$paper,$ash,$sb,$pb,$ab,$pen)
    $g.FillRectangle($ab, 17, 15, 26, 30)
    $g.DrawRectangle($pen, 17, 15, 26, 30)
    $g.FillRectangle($sb, 17, 15, 6, 30)
    $g.DrawLine($pen, 26, 23, 38, 23)
    $g.DrawLine($pen, 26, 29, 38, 29)
    $g.DrawLine($pen, 26, 35, 34, 35)
}

# 2. Klien (Briefcase / Folder)
New-RetroBadgeIcon "klien" {
    param($g,$ink,$paper,$ash,$sb,$pb,$ab,$pen)
    $g.DrawRectangle($pen, 24, 15, 12, 6)
    $g.FillRectangle($ab, 15, 21, 30, 22)
    $g.DrawRectangle($pen, 15, 21, 30, 22)
    $g.DrawLine($pen, 15, 30, 45, 30)
    $g.FillRectangle($sb, 28, 27, 4, 6)
}

# 3. Antigravity (Geometric "A" / Spark)
New-RetroBadgeIcon "antigravity" {
    param($g,$ink,$paper,$ash,$sb,$pb,$ab,$pen)
    $pts = @(
        [System.Drawing.Point]::new(30, 14),
        [System.Drawing.Point]::new(18, 44),
        [System.Drawing.Point]::new(24, 44),
        [System.Drawing.Point]::new(30, 28),
        [System.Drawing.Point]::new(36, 44),
        [System.Drawing.Point]::new(42, 44)
    )
    $g.FillPolygon($sb, $pts)
    $g.FillRectangle($sb, 23, 33, 14, 4)
}

# 4. Brave (Shield / Compass)
New-RetroBadgeIcon "brave" {
    param($g,$ink,$paper,$ash,$sb,$pb,$ab,$pen)
    $shield = @(
        [System.Drawing.Point]::new(18, 16),
        [System.Drawing.Point]::new(42, 16),
        [System.Drawing.Point]::new(40, 34),
        [System.Drawing.Point]::new(30, 44),
        [System.Drawing.Point]::new(20, 34)
    )
    $g.FillPolygon($ab, $shield)
    $g.DrawPolygon($pen, $shield)
    $g.FillEllipse($sb, 26, 24, 8, 8)
}

# 5. WhatsApp (Monochrome Speech Bubble)
New-RetroBadgeIcon "whatsapp" {
    param($g,$ink,$paper,$ash,$sb,$pb,$ab,$pen)
    $g.FillEllipse($ab, 16, 15, 28, 26)
    $g.DrawEllipse($pen, 16, 15, 28, 26)
    $tail = @(
        [System.Drawing.Point]::new(20, 36),
        [System.Drawing.Point]::new(16, 44),
        [System.Drawing.Point]::new(27, 40)
    )
    $g.FillPolygon($ab, $tail)
    $g.DrawPolygon($pen, $tail)
    $g.FillEllipse($sb, 23, 26, 3, 3)
    $g.FillEllipse($sb, 29, 26, 3, 3)
    $g.FillEllipse($sb, 35, 26, 3, 3)
}

# Update Desktop shortcuts with custom monochrome icons
$desktop = [Environment]::GetFolderPath("Desktop")
$wsh = New-Object -ComObject WScript.Shell

$lnkMap = @{
    "00 SKRIPSI YAFI.lnk" = "skripsi.ico"
    "Klien.lnk"           = "klien.ico"
    "Antigravity.lnk"     = "antigravity.ico"
    "Brave.lnk"           = "brave.ico"
}

foreach ($lnkName in $lnkMap.Keys) {
    $lnkPath = Join-Path $desktop $lnkName
    if (Test-Path $lnkPath) {
        $sc = $wsh.CreateShortcut($lnkPath)
        $sc.IconLocation = (Join-Path $iconDir $lnkMap[$lnkName]) + ",0"
        $sc.Save()
        Write-Output "Updated shortcut icon: $lnkPath"
    }
}

$waUrl = Join-Path $desktop "WhatsApp.url"
$waIco = Join-Path $iconDir "whatsapp.ico"
$urlContent = "[InternetShortcut]`r`nURL=whatsapp:`r`nIconFile=$waIco`r`nIconIndex=0"
Set-Content -Path $waUrl -Value $urlContent -Encoding ASCII
Write-Output "Updated WhatsApp shortcut icon: $waUrl"
