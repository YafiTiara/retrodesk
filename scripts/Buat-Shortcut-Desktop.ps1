$desktop = [Environment]::GetFolderPath("Desktop")
$wsh = New-Object -ComObject WScript.Shell

function Make-Shortcut($name, $target, $args, $icon, $workDir) {
    $lnkPath = Join-Path $desktop "$name.lnk"
    $sc = $wsh.CreateShortcut($lnkPath)
    $sc.TargetPath = $target
    if ($args) { $sc.Arguments = $args }
    if ($icon) { $sc.IconLocation = $icon }
    if ($workDir) { $sc.WorkingDirectory = $workDir }
    $sc.Save()
    Write-Output "Created: $lnkPath"
}

Make-Shortcut "00 SKRIPSI YAFI" "D:\01_AKADEMIK_UNJ\00 SKRIPSI YAFI" $null "shell32.dll,3" "D:\01_AKADEMIK_UNJ\00 SKRIPSI YAFI"
Make-Shortcut "Klien" "D:\05_ACADEMIC_CONSULTING\Klien" $null "shell32.dll,3" "D:\05_ACADEMIC_CONSULTING\Klien"
Make-Shortcut "Antigravity" "C:\Users\Yafii\AppData\Local\Programs\antigravity\Antigravity.exe" $null "C:\Users\Yafii\AppData\Local\Programs\antigravity\Antigravity.exe,0" "C:\Users\Yafii\AppData\Local\Programs\antigravity"
Make-Shortcut "Brave" "C:\Users\Yafii\AppData\Local\BraveSoftware\Brave-Browser\Application\brave.exe" $null "C:\Users\Yafii\AppData\Local\BraveSoftware\Brave-Browser\Application\brave.exe,0" "C:\Users\Yafii\AppData\Local\BraveSoftware\Brave-Browser\Application"
Make-Shortcut "WhatsApp" "explorer.exe" "whatsapp:" $null $null
