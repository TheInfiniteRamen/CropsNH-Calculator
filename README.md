# CropsNH Calculator

A companion calculator for **[CropsNH](https://gtnh.miraheze.org/wiki/CropsNH)**, the custom crop system in the [GT: New Horizons](https://www.gtnewhorizons.com/) Minecraft modpack. Pick a crop and dial in the parameters that affect growth (stats, water/fertilizer, sky access, biome) to see its **growth time**, **harvest yield**, and **outputs per hour / day**.

The growth and yield math mirrors the mod's source (`TileEntityCropSticks`) exactly, including integer truncation, so the numbers match in-game behavior. Crop data (177 crops: tier, growth points, drop tables) is parsed from the GTNH wiki.

Built with **React** + **[Vite](https://vitejs.dev/)**. Just source — open it in any editor.

## Run it

Requires [Node.js](https://nodejs.org/) 18+.

```bash
npm install
npm run dev
```

That starts the dev server and opens the app at http://localhost:5178.

Other scripts:
- `npm run build` — production build into `dist/`
- `npm run preview` — preview the production build

## Project layout

```
index.html          entry
vite.config.js       Vite config
src/
  App.jsx            UI
  calc.js            growth/harvest math (mirrors the mod source)
  styles.css
  data/crops.json    177-crop database
branding/            app icon + generator
src-tauri/           optional desktop-app build (see below)
```

## Optional: build a native desktop app

The `src-tauri/` folder packages the app as a small native desktop executable with [Tauri](https://tauri.app/). This is optional — it's not needed to run the app above.

Additionally requires the [Rust toolchain](https://rustup.rs/) and WebView2 (preinstalled on Windows 10/11).

```bash
npm run tauri build
```

Produces an installer and a portable `.exe` under `src-tauri/target/release/`.

## Regenerate the icon

The app icon composites the Thiosulfine flower texture with the GTNH symbol (both in `branding/`):

```bash
npm run icons
npx tauri icon branding/icon.png   # only if you also build the desktop app
```

---

*Fan-made tool. Not affiliated with or endorsed by GT: New Horizons. Game assets (crop textures, GTNH logo) belong to their respective owners.*
