# Mathgic

Mathgic is a static HTML5 canvas trigonometry RPG designed for direct hosting on GitHub Pages with zero build step.

## Run Locally

Serve the repository root with any static HTTP server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/` in your browser.
Append `?dev=1` to enable the floating developer tools panel (`DEV`), or `?audio=off` to mute the audio engine at startup.

## Deploy on GitHub Pages

1. Push the `github-ready` branch to your GitHub repository.
2. Open **Settings > Pages** on GitHub.
3. Set **Source** to **Deploy from a branch**.
4. Select branch `github-ready` and folder `/ (root)`, then click **Save**.

All asset URLs use clean relative paths and `.nojekyll` is included so both root sites (`https://<user>.github.io/`) and project sites (`https://<user>.github.io/<repo>/`) work out of the box.

## Project Structure

- `index.html` — Entry point and DOM shell
- `src/css/main.css` — Stylesheet and `@font-face` declarations
- `src/js/core/` — Core game loop (`game.js`), PRNG, event log, telemetry, and QoL helpers
- `src/js/config/` — Shared UI layout configuration
- `src/js/graphics/` — Tilemap, sprites, UI icons, and pixel VFX renderers
- `src/js/ui/` — Main menu, overlays, cutscenes, combat feedback, wardrobe, and Theta companion
- `src/js/dev/` — Automated showcase helpers (enabled with `?dev=1`)
- `src/js/vendor/` — Third-party `anime.min.js`
- `src/audio/` — WebAudio manager, synth voices, music sequencer, and manifests
- `assets/fonts/` — Pixel and monospace webfont assets
