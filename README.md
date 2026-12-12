# Coasterland VR

[Play in a headset or desktop browser](https://mmoritz2.github.io/coasterland-vr/)

![Redline promotional art](assets/redline.webp)

Coasterland is a browser-based 3D park with five roller coasters, four midway rides and free exploration. The selector uses illustrated promotional art. The ride itself runs in real time in Three.js, with a photographic alpine panorama, animated water, procedural audio and track banking calculated from each route.

## Headset

1. Open the [game](https://mmoritz2.github.io/coasterland-vr/) in a WebXR browser such as Meta Quest Browser.
2. Sit down facing forward, select a ride and press **Enter VR**. Accept the browser's immersive session prompt if it appears.
3. Press the trigger to pause and open the ride menu. Aim at an option and pull the trigger again to select. Squeeze the grip to resume. Choose **Leave VR** to return to the browser.

The comfort vignette starts on in VR. Try **Drift** or **Sky Wheel** first. The high-speed rides include strong banking, drops and inversions. Stop if you feel uncomfortable. For lower rendering load, choose **Settings → Graphics → Performance** before entering VR. Walk with the left stick and snap-turn with the right stick in Explore mode.

## Attractions

| Coaster | Highlight |
| --- | --- |
| Redline | An 84 m climb above the station and a long plunge into the forest |
| Skyhawk | Airtime, a vertical loop and a descending helix |
| Blackwing | Five inversions, including a double corkscrew, under twilight lighting |
| Afterburn | A magnetic launch through illuminated rings followed by a top hat and loop |
| Drift | Low sweeping turns over the lake without inversions |

**Park rides** offers Sky Wheel, Carousel, Free Fall and Sky Swing. Choose **Explore** to walk the paths. Riders can switch attractions from the menus without returning to the station.

## Desktop

Choose a ride and click **Ride now**. Drag the view to look around. Use **Skip lift** to jump to the first drop on a lift coaster.

| Input | Action |
| --- | --- |
| 1 / 2 / 3 | Front seat, chase camera, aerial view |
| Space / R | Pause or resume / restart the coaster |
| Tab / Esc | Next attraction / back to the selector |
| M / C / F | Toggle sound / comfort vignette / fullscreen |
| WASD or arrows / Shift | Walk / run in Explore |
| Left and right arrows | Browse rides in the selector |

## Development

Serve the repository root with a static web server. No build step or production package installation is required. The browser needs WebGL 2. For example, run `python -m http.server 8179 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8179/). Use the HTTPS Pages link for headset access.

The optional browser checks use Node.js, Playwright and Meta's Immersive Web Emulation Runtime. With the local server running, run the following in a second terminal.

```sh
npm install
npx playwright install chromium --only-shell
npm test
```

The tests write screenshots to `output/`. They exercise complete coaster circuits, other attractions, camera modes and emulated VR controller interactions. A physical headset is still needed to evaluate comfort and frame rate. Speed and G-force readouts are simulation estimates.

## Assets

- Three.js r180, Inter and Anton are served locally. See their licenses in [assets](assets/).
- [Alps Field](https://polyhaven.com/a/alps_field) by Andreas Mischok and [Grass Path 2](https://polyhaven.com/a/grass_path_2) from Poly Haven are CC0.
- The promotional art and pine cutout were generated for Coasterland. The game synthesizes its sounds with Web Audio.

