# Blockvale artwork

The current artwork is drawn in code. [pixels.js](pixels.js) builds original swatches for the terrain, crops and creature surfaces. [mineral-art.js](mineral-art.js) draws ore seams, lamps, masonry, equipment stations and cut gemstones. [tiles.js](tiles.js) combines these with the workstations and supplies in one 128 × 256 atlas. Every face has a 16 × 16 tile. The renderer uses nearest-neighbor sampling up close and lower-resolution levels at a distance, stopping at one texel per tile. The hotbar, VR wrist screen and held blocks use the same designs.

The mine chambers and galleries in [caverns.js](caverns.js) use the same editable blocks as the player. Colored lamp falloff is baked into nearby vertices during chunk meshing.

[sky.js](sky.js) draws the daylight gradient, sun, moon, stars and drifting cloud banks. [light.js](light.js) uses nearby block heights for shadows and water depth. The sky and water work in stereo without a separate camera render.

## Archived artwork

The earlier photographic terrain sheet in [materials.png](materials.png) was generated for Blockvale with ImageGen. Previous versions also used Coasterland’s [day](../assets/alps.jpg) and [night](../assets/moonsky.webp) panoramas. The pixel-art version does not load these three files.

### Original terrain atlas prompt

> A single square photorealistic material texture atlas asset for an original high fidelity building game. Perfectly flat, orthographic top down scans. Exactly 4 rows and 4 columns of equal-sized square tiles, strictly 25 percent width each. 16 textures total. Each texture square abuts adjacent textures DIRECTLY with no border, no frame, no spacing, no padding anywhere. Continuous edge-to-edge. No text or words. No spheres, no cubes. Each texture should tile seamlessly with itself. Uniform indirect diffuse studio daylight, tactile realistic fine detail, natural saturated pleasing outdoors colors, no hard shadows, no objects or vistas. Materials occupy 1 meter square each, not macro closeups.
>
> Top row left to right: dense lush vivid spring green short meadow grass viewed from above | rich ochre brown earthen soil flecked with tiny pebbles | cool mid grey solid rock face, gently fractured natural granite | dark warm red-brown cedar tree bark with vertical fissures.
>
> Second row left to right: horizontal light honey oak planks, staggered | pale golden beach sand with wind ripples | dense green broadleaf hedge in dappled light | classic burnt sienna clay brick wall in running bond with slender mortar.
>
> Third row left to right: dense pink cherry blossoms on branches filling the frame | dense deep forest evergreen needles | rough hewn slate stone masonry wall | thatched straw roofing.
>
> Bottom row left to right: dark graphite slate tiles | pale chalky cream plaster | exquisite natural end grain log rings filling the square | dark brown loamy earth cross section with sod cap, a band of green grass at the TOP edge growing down for about 18 percent of the tile's height with some fine draping roots, rest is deep soil.
>
> Strict grid aligned 4 by 4, equal edge length tile atlas, no text or outlines.
