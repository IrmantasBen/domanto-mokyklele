# Paprastas vietinis serveris testavimui: http://localhost:8765/
param([int]$Port = 8765)
$Root = [IO.Path]::GetFullPath((Join-Path (Split-Path $PSScriptRoot -Parent) 'app'))
$mime = @{
    '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'; '.webmanifest' = 'application/manifest+json'; '.png' = 'image/png'
    '.svg' = 'image/svg+xml'; '.bin' = 'application/octet-stream'; '.mp3' = 'audio/mpeg'
}
$l = New-Object Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
Write-Host "Serving $Root on http://localhost:$Port/"
while ($l.IsListening) {
    $ctx = $l.GetContext()
    try {
        $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
        if ($path.EndsWith('/')) { $path += 'index.html' }
        $full = [IO.Path]::GetFullPath((Join-Path $Root ($path.TrimStart('/').Replace('/', '\'))))
        if ($full.StartsWith($Root) -and (Test-Path $full -PathType Leaf)) {
            $bytes = [IO.File]::ReadAllBytes($full)
            $ct = $mime[[IO.Path]::GetExtension($full).ToLower()]
            $ctx.Response.ContentType = if ($ct) { $ct } else { 'application/octet-stream' }
        } else {
            $ctx.Response.StatusCode = 404
            $bytes = [Text.Encoding]::UTF8.GetBytes('404')
        }
        $ctx.Response.Headers['Cache-Control'] = 'no-store'
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {} finally { $ctx.Response.Close() }
}
