# Blockvale

[Open Blockvale](https://mmoritz2.github.io/coasterland-vr/skyforge/) in Meta Quest Browser and choose **Enter VR** with both controllers awake. Choose **Play** for a desktop or touch screen.

Blockvale is an original single-player voxel sandbox. At the title, select the world name to choose one of three landscapes and either **Creative** or **Survival**. Each combination keeps a separate save in this browser. Closing the game keeps your blocks, position, inventory and time of day. Clearing site data removes the saves. A different browser or headset starts fresh.

## Your first build

Look down at the meadow. The orange outline on your left shows which block you can mine. The blue outline on the right shows where you'll place a block. Start with a wall, then open the bag and switch **Single block** to **Line** to place up to five blocks at once in the direction you face. An obstacle stops the line. Undo in the bag reverses the whole last edit.

In Creative you have unlimited blocks and can fly. In Survival, mine two meadow blocks, open **Bag → Craft** and pick **Thatch** to turn them into four roofing blocks. One cedar log makes four boards. You can mine the cabin too. Watch your air underwater and take care on high drops. Health recovers over time and your inventory stays with you after a respawn.

## Controls

| Action | Quest | Desktop |
| --- | --- | --- |
| Walk and turn | Left stick and right stick snap turn | WASD and mouse, or arrows to look |
| Mine and place | Left and right triggers | Left and right mouse buttons |
| Cycle blocks | Grips | Wheel or 1–8 |
| Bag and recipes | X, aim and tap either trigger | E or Tab |
| Jump and swim up | A | Space |
| Toggle Creative flight | B | G |
| Fly up and down | A and Y | Space and Shift |
| Undo | Bag → Undo | Z |
| Single block or line | Bag → Single block / Line | B |
| Return to spawn | Bag → Menu → Home | H |
| Pause or exit | Bag → Menu | Esc or P |
| Fullscreen and sound | Browser and in-game menu | F and M |

On touch screens drag the view, walk with the left stick, and use the action buttons on the right. Use the bag at the end of the block bar to change materials and toggle flight.

## Development

Serve the repository root over HTTP on localhost or use HTTPS on a headset. The game loads the existing Three.js modules and Inter font from the parent assets folder. The tile atlas, terrain, animations and audio are generated locally.

Run the following from the repository root with the existing development dependencies and Chrome available.

```sh
python -m http.server 8386 --bind 127.0.0.1
```

In another terminal, run the logic and browser tests.

```sh
node skyforge/logic.test.js
node skyforge/check.cjs http://127.0.0.1:8386/skyforge/ all
```

The browser suite uses fresh storage, Playwright and IWER Quest 2 emulation. You can pass `vr`, `touch` or `desktop` instead of `all` to run one part.
