# Write each shipping raster's origin into the file itself (impeccable embed-prompt), so the page's images say where they came from.
# Run from the project folder after make-art.js, make-shots.js or a new og.jpg.
$ErrorActionPreference = 'Stop'
$imp = Join-Path $env:USERPROFILE '.agents\skills\impeccable\scripts\impeccable.cmd'
$mj = @{
  'docs/assets/art/birds.webp' = 'Midjourney: copperplate engraving vignette from a 19th century sheet music title page, two small songbirds facing each other and singing on one curved branch, fine cross-hatching and stipple, black ink line art on pure white paper, centered, isolated, generous white margin, no text --ar 3:2 --style raw (image 1 of job 6c3f9ad0; cropped and whitened by work/tests/make-art.js)'
  'docs/assets/art/lyre.webp'  = 'Midjourney: engraved tailpiece ornament from a 19th century printed music score, a small symmetrical lyre between two slender laurel sprigs, delicate black ink line engraving with fine hatching on pure white paper, centered, isolated, wide white margin, no text --ar 2:1 --style raw (image 3 of job f02732a0; cropped by work/tests/make-art.js)'
  'docs/assets/art/paper.webp' = 'Midjourney: seamless texture of fine smooth cotton paper used for printing music scores, barely visible soft fibers, very pale cool lavender grey, flat even light, no shadows, no vignette, no objects --tile --ar 1:1 --style raw (image 1 of job a52245ae; reduced to a faint grain on #f1f0f7 by work/tests/make-art.js)'
}
foreach ($f in $mj.Keys) { & $imp embed-prompt $f --prompt $mj[$f] | Out-Null; "ok $f" }
$shot = 'Screenshot of the Duet extension on YouTube video cqGjhVJWtEg (Spider-Man: Across the Spider-Verse trailer, YouTube captions and translation), captured by work/tests/frames.js and cropped by work/tests/make-shots.js'
Get-ChildItem docs/assets/shots -Recurse -Filter *.webp | ForEach-Object { & $imp embed-prompt $_.FullName --prompt $shot | Out-Null }
"ok shots"
if (Test-Path docs/assets/og.jpg) { & $imp embed-prompt docs/assets/og.jpg --prompt 'Screenshot of the Duet project page (docs/index.html), first viewport, rendered by work/tests/render.js' | Out-Null; 'ok og' }
& $imp embed-prompt --scan docs/assets
