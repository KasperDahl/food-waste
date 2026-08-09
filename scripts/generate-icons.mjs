import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const BG = '#2563eb'
const FG = '#ffffff'

// letterFrac = fraction of the tile the F glyph fills (both dimensions).
// Standard icons use 0.70; the maskable icon uses 0.55 so the glyph lives
// inside Android's ~80% safe zone with margin to spare.
function tileSvg(size, letterFrac) {
  const cx = size / 2
  const cy = size / 2
  const h = size * letterFrac
  const w = h * 0.62
  const stroke = h * 0.16
  const x0 = cx - w / 2
  const y0 = cy - h / 2
  const midY = y0 + h * 0.42
  const midW = w * 0.72
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${BG}"/>
  <g fill="${FG}">
    <rect x="${x0}" y="${y0}" width="${stroke}" height="${h}"/>
    <rect x="${x0}" y="${y0}" width="${w}" height="${stroke}"/>
    <rect x="${x0}" y="${midY}" width="${midW}" height="${stroke}"/>
  </g>
</svg>`
}

async function render(svg, size, outPath) {
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(outPath)
  console.log(`wrote ${outPath}`)
}

const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')
await mkdir(outDir, { recursive: true })

await render(tileSvg(192, 0.70), 192, resolve(outDir, 'icon-192.png'))
await render(tileSvg(512, 0.70), 512, resolve(outDir, 'icon-512.png'))
await render(tileSvg(512, 0.55), 512, resolve(outDir, 'icon-512-maskable.png'))

// Also drop the raw SVG for reference / future edits.
await writeFile(resolve(outDir, 'icon.svg'), tileSvg(512, 0.70))
console.log('done')
