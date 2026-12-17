// IDs 0–64 belong to the original save format. Keep every new placeable
// block consecutive, then put the two picks after the end of the atlas.
export const additions=[
  ['Coal','#303344'],['Iron ore','#e6a48e'],['Silver ore','#c0efff'],['Gold ore','#ffcf36'],
  ['Amethyst','#ba79ff'],['Jade','#39e991'],['Ruby','#ff4265'],['Sun opal','#ff9351'],
  ['Cast iron','#969daa'],['Silver block','#cdeaf6'],['Gold block','#ffca26'],['Bronze','#cd8152'],
  ['Steel','#647895'],['Brass','#e6a34b'],['Rivet plate','#4c566e'],['Iron grate','#565e6d'],
  ['Cobble','#86868b'],['Stone brick','#9095a2'],['Dusk brick','#494768'],['Sandstone','#dfbb75'],
  ['Sun carving','#e9ba61'],['Fluted marble','#f5ede1'],['Terracotta','#bd5e45'],['Obsidian','#332851'],
  ['Pine boards','#ad7946'],['Rose boards','#e89099'],['Birch boards','#e6c996'],['Smoked oak','#764135'],
  ['Supply crate','#aa6632'],['Bookcase','#9e572d'],['Oak panel','#bc8850'],['Mine brace','#865635'],
  ['Frost lamp','#72cdff'],['Violet lamp','#b184ff'],['Jade lamp','#42f89c'],['Ruby lamp','#ff5072'],
  ['Ember lamp','#ff8830'],['Pearl lamp','#fff3cb'],['Gold lantern','#ffc934'],['Night lantern','#6e78ff'],
  ['Ocean glass','#32acee'],['Lilac glass','#b58bf7'],['Fern glass','#4ad285'],['Garnet glass','#ff526b'],
  ['Amber glass','#ff982e'],['Frost glass','#bdfaff'],['Honey glass','#ffd456'],['Smoke glass','#75769b'],
  ['Quartz prism','#42e5e2'],['Amethyst cut','#ac68f2'],['Jade cut','#2ad389'],['Ruby cut','#eb355c'],
  ['Opal cut','#ff9145'],['Amber cut','#ffcc33'],['Azure cut','#4275fb'],['Night prism','#7861cd'],
  ['Forge','#a44d29'],['Stonecutter','#778999'],['Spring pad','#59ce91'],['Life spring','#ef5477'],
  ['Camp gate','#529ee0'],['Glow moss','#86df61'],['Riftstone','#61459d'],['Deepstone','#353652'],
  ['Iron pick','#d8effc'],['Prism pick','#5bfff6']
]
export const chapters=['Basics','Workshop','Tools','Finishes','Farm','Metals','Stone','Timber','Lights','Glass','Jewels','Devices','Delving','Salvage']
export const jewels=[16,69,70,71,72,18,61,51]
export const oreDepth=[26,24,20,16,19,15,12,9]
export const tier=id=>({40:1,41:2,42:3,129:3,130:4})[id]||0
export const requirement=id=>id===61?2:id>=65&&id<=72?[0,1,2,2,2,2,3,3][id-65]:0
export const toolName=['Any tool','Wood pick','Stone pick','Copper or iron pick']
export const deviceActions={121:'Forge',122:'Cut stone',124:'Heal for one grain',125:'Return to camp'}
export const stationBlock=id=>id>=32&&id<=36||id===121||id===122
export const newLight=id=>id>=97&&id<=104||id===121||id>=124&&id<=127
export const cutout=id=>id>=105&&id<=112||id===80
export const deepRock=id=>id>=65&&id<=88||id>=113&&id<=128
export const extendedRecipes=[
  // Metals
  [73,2,{66:1,31:1},33],[74,2,{67:1,31:1},33],[75,2,{68:1,31:1},33],[76,3,{49:2,73:1},33],
  [77,2,{73:2,65:1},121],[78,3,{49:2,75:1},121],[79,4,{77:1,73:1},121],[80,6,{73:2},32],
  // Stone
  [81,4,{3:3}],[82,6,{81:4},122],[83,6,{128:3,14:1},122],[84,4,{6:3}],
  [85,4,{84:2,18:1},122],[86,6,{25:3},122],[87,4,{13:2,31:1},33],[88,3,{21:2,65:1},33],
  // Timber
  [89,6,{4:1,19:1}],[90,6,{4:1,15:1}],[91,6,{4:1,6:1}],[92,6,{5:4,31:1},33],
  [93,2,{5:2,48:2},32],[94,2,{5:3,56:2,15:1},32],[95,4,{5:3,22:1},32],[96,4,{4:1,48:2},32],
  // Lamps and windows
  ...[16,69,70,71,72,74,75,51].map((gem,j)=>[97+j,4,{[gem]:1,9:1,65:1},33]),
  ...[61,69,70,71,72,11,18,31].map((dye,j)=>[105+j,8,{[dye]:1,9:4},33]),
  // Compressed gemstones
  ...jewels.map((gem,j)=>[113+j,1,{[gem]:4},122]),
  // Devices and cave stone
  [121,1,{73:2,3:4,65:1},32],[122,1,{73:1,5:2,3:2},32],
  [123,2,{77:1,70:1,5:2},121],[124,1,{71:1,74:2,16:1},121],
  [125,1,{72:1,69:2,88:2},121],[126,4,{24:2,16:1}],[127,4,{69:1,128:2},122],[128,4,{3:2,21:1},33],
  // Mining equipment and alternative supplies
  [129,1,{73:3,48:1},32],[130,1,{77:2,72:1,71:1},121],
  [31,4,{65:1}],[46,1,{65:1,80:1},32],[49,4,{20:2,65:1},33],[50,4,{126:1,58:1}],
  [10,6,{75:1,9:2},121],[35,2,{65:1,81:2}],
  ...jewels.map((gem,j)=>[gem,4,{[113+j]:1}])
]
export function miningHint(id){
  if(id===61)return 'Sapphire  •  Below height 15  •  Stone pick or better'
  if(id>=65&&id<=72)return additions[id-65][0]+'  •  Below height '+oreDepth[id-65]+'  •  '+toolName[requirement(id)]
  return ({129:'Iron pick  •  Cut a five-block line through matching rock',130:'Prism pick  •  Cut a 3 × 3 face of matching rock',
    121:'Forge  •  Use for steel, brass and devices',122:'Stonecutter  •  Shape bricks and cut jewels',
    123:'Spring pad  •  Step on it to bounce higher',124:'Life spring  •  Trade one grain for a full heal',125:'Camp gate  •  Use to travel back to Millbrook'})[id]
}
