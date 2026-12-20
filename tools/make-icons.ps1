# Sugeneruoja programėlės ikonas (gilė Giliukas) -> app\icons\icon-192.png, icon-512.png
Add-Type -AssemblyName System.Drawing
$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'app\icons'
New-Item -ItemType Directory -Force $out | Out-Null

function C($hex) { [Drawing.ColorTranslator]::FromHtml($hex) }
function B($hex) { New-Object Drawing.SolidBrush (C $hex) }

function New-Icon([int]$S, [string]$path) {
    $bmp = New-Object Drawing.Bitmap $S, $S
    $g = [Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $rect = New-Object Drawing.Rectangle 0, 0, $S, $S
    $bg = New-Object Drawing.Drawing2D.LinearGradientBrush $rect, (C '#9BDAFF'), (C '#3D8BFF'), 90.0
    $g.FillRectangle($bg, $rect)
    $g.FillEllipse((B '#93DB86'), [single](-0.3 * $S), [single](0.80 * $S), [single](1.6 * $S), [single](0.6 * $S))
    $cx = $S / 2
    # gilės kūnas
    $g.FillEllipse((B '#D69A58'), [single]($cx - 0.2 * $S), [single](0.35 * $S), [single](0.4 * $S), [single](0.47 * $S))
    $g.FillEllipse((B '#E8B57A'), [single]($cx - 0.16 * $S), [single](0.45 * $S), [single](0.07 * $S), [single](0.25 * $S))
    # kepurėlė
    $g.FillEllipse((B '#7B4F2C'), [single]($cx - 0.255 * $S), [single](0.245 * $S), [single](0.51 * $S), [single](0.22 * $S))
    $capPath = New-Object Drawing.Drawing2D.GraphicsPath
    $capPath.AddEllipse([single]($cx - 0.255 * $S), [single](0.245 * $S), [single](0.51 * $S), [single](0.22 * $S))
    $g.SetClip($capPath)
    $pen = New-Object Drawing.Pen (C '#5E3A1E'), ([single](0.012 * $S))
    foreach ($i in -4..4) {
        $x = $cx + $i * 0.06 * $S
        $g.DrawLine($pen, [single]($x - 0.04 * $S), [single](0.24 * $S), [single]($x + 0.04 * $S), [single](0.47 * $S))
    }
    $g.ResetClip()
    $stem = New-Object Drawing.Pen (C '#5E3A1E'), ([single](0.04 * $S))
    $stem.StartCap = $stem.EndCap = [Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($stem, [single]$cx, [single](0.26 * $S), [single]($cx + 0.06 * $S), [single](0.16 * $S))
    # veidas
    foreach ($d in -1, 1) {
        $ex = $cx + $d * 0.075 * $S
        $g.FillEllipse((B '#FFFFFF'), [single]($ex - 0.038 * $S), [single](0.535 * $S), [single](0.076 * $S), [single](0.092 * $S))
        $g.FillEllipse((B '#2B2B33'), [single]($ex - 0.02 * $S), [single](0.565 * $S), [single](0.045 * $S), [single](0.05 * $S))
        $g.FillEllipse((B '#FFFFFF'), [single]($ex - 0.002 * $S), [single](0.57 * $S), [single](0.015 * $S), [single](0.015 * $S))
        $g.FillEllipse((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(110, 255, 123, 123))), [single]($cx + $d * 0.13 * $S - 0.03 * $S), [single](0.66 * $S), [single](0.06 * $S), [single](0.045 * $S))
    }
    $smile = New-Object Drawing.Pen (C '#6B2E1E'), ([single](0.02 * $S))
    $smile.StartCap = $smile.EndCap = [Drawing.Drawing2D.LineCap]::Round
    $g.DrawArc($smile, [single]($cx - 0.06 * $S), [single](0.62 * $S), [single](0.12 * $S), [single](0.08 * $S), 20, 140)
    $g.Dispose()
    $bmp.Save($path, [Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}
New-Icon 192 (Join-Path $out 'icon-192.png')
New-Icon 512 (Join-Path $out 'icon-512.png')
Write-Host "Icons -> $out"
