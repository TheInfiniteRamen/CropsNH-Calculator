// Builds the app icon: the CropsNH Thiosulfine Flower texture, trimmed and centered to
// fill the tile, with the regular GTNH symbol overlaid on top in the bottom-right corner.
// Emits icon.png + PNG sizes + app.ico.   Run: node branding/gen-icon.mjs   (npm run icons)
import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Source art lives alongside this script so icon regeneration works from a fresh clone.
const flowerPath = path.join(__dirname, 'thiosulfine-flower.png')
// Regular GTNH symbol (copied from the modpack's .minecraft/icon.png), not the wiki logo.
const symbolPath = path.join(__dirname, 'gtnh-symbol.png')

const S = 1024

// Dark rounded-tile background (no outer border).
const bgSvg = `<svg width="${S}" height="${S}" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0.2" y2="1">
    <stop offset="0" stop-color="#33230f"/><stop offset="1" stop-color="#141110"/>
  </linearGradient></defs>
  <rect x="0" y="0" width="${S}" height="${S}" rx="200" fill="url(#bg)"/>
</svg>`
const bg = await sharp(Buffer.from(bgSvg)).png().toBuffer()

// Flower: trim transparent padding (so it centers visually, not by the 16x16 frame),
// then upscale with nearest-neighbour (crisp pixels) to fill the tile, and center.
const flowerBuf = await sharp(flowerPath).trim().resize({ height: 860, kernel: 'nearest' }).png().toBuffer()
const fMeta = await sharp(flowerBuf).metadata()
const flowerLeft = Math.round((S - fMeta.width) / 2)
const flowerTop = Math.round((S - fMeta.height) / 2)

// GTNH symbol overlaid bottom-right on a subtle dark rounded badge (thin amber border) for legibility.
const symW = 384
const symH = Math.round((symW * 76) / 128)
const symbol = await sharp(symbolPath).resize(symW, symH, { fit: 'contain' }).png().toBuffer()
const inset = 28
const symLeft = S - symW - inset
const symTop = S - symH - inset
const pad = 24
const badgeW = symW + pad * 2
const badgeH = symH + pad * 2
const badgeSvg = `<svg width="${badgeW}" height="${badgeH}" xmlns="http://www.w3.org/2000/svg">
  <rect x="4" y="4" width="${badgeW - 8}" height="${badgeH - 8}" rx="44" fill="#0f0d0b" fill-opacity="0.8" stroke="#e8a33d" stroke-width="8"/>
</svg>`
const badge = await sharp(Buffer.from(badgeSvg)).png().toBuffer()

const icon = await sharp(bg)
  .composite([
    { input: flowerBuf, left: flowerLeft, top: flowerTop },
    { input: badge, left: symLeft - pad, top: symTop - pad },
    { input: symbol, left: symLeft, top: symTop },
  ])
  .png()
  .toBuffer()

await sharp(icon).toFile(path.join(__dirname, 'icon.png'))

// PNG sizes + multi-size Windows .ico.
const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024]
const pngPaths = {}
for (const s of sizes) {
  const p = path.join(__dirname, `icon-${s}.png`)
  await sharp(icon).resize(s, s).png().toFile(p)
  pngPaths[s] = p
}
const ico = await pngToIco([16, 24, 32, 48, 64, 128, 256].map((s) => pngPaths[s]))
await writeFile(path.join(__dirname, 'app.ico'), ico)

console.log('Wrote icon.png, icon-*.png and app.ico (centered Thiosulfine flower + GTNH symbol overlay).')
