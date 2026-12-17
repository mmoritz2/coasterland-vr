import * as T from './assets/three.module.min.js'
import { group, box, rod, oval, finish, weld, pipe, drum, hoop, label } from './models.js'

// Each outfit has three reductions of the same rig. Vertices carry two bone
// influences, a wardrobe material, texture coordinates and a portrait mask.
const raw = await fetch(new URL('./assets/visitors.bin', import.meta.url))
if (!raw.ok) throw Error('Missing visitor geometry')
const bytes = new DataView(await raw.arrayBuffer())
let cursor = 0
function unpack(style) {
  const vertices = bytes.getUint32(cursor, true),
    count = bytes.getUint32(cursor + 4, true)
  cursor += 8
  const xyz = new Float32Array(vertices * 3),
    rig = new Uint8Array(vertices * 4),
    tex = new Float32Array(vertices * 3)
  for (let i = 0; i < vertices; i++, cursor += 16) {
    for (let j = 0; j < 3; j++) xyz[3 * i + j] = bytes.getInt16(cursor + 2 * j, true) / 30000
    for (let j = 0; j < 4; j++) rig[4 * i + j] = bytes.getUint8(cursor + 6 + j)
    // Tuck the long fringe inside the fedora, clear of the eyes and brim.
    if ((style === 7 || style === 10) && rig[4 * i + 3] === 3) {
      const a = 3 * i
      const trim = T.MathUtils.smoothstep(xyz[a + 2], 0.044, 0.1)
      xyz[a + 1] += trim * Math.max(0, (style === 7 ? 0.718 : 0.731) - xyz[a + 1])
      xyz[a + 2] -= trim * 0.015
      xyz[a] *= 0.91
    }
    tex[3 * i] = bytes.getUint16(cursor + 10, true) / 65535
    tex[3 * i + 1] = bytes.getUint16(cursor + 12, true) / 65535
    tex[3 * i + 2] = bytes.getUint8(cursor + 14) / 255
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(xyz, 3))
  g.setAttribute('rig', new T.BufferAttribute(rig, 4))
  g.setAttribute('fabric', new T.BufferAttribute(tex, 3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, cursor, count), 1))
  cursor += count * 2
  g.computeVertexNormals()
  return g
}
const loader = new T.TextureLoader()
function texture(id) {
  const map = loader.load('assets/' + id + '.webp')
  map.colorSpace = T.SRGBColorSpace
  map.flipY = false
  map.anisotropy = 4
  return map
}
const faces = texture('visages'),
  classic = texture('faces'),
  wardrobe = texture('wardrobe')
const styles = 12
// Chest prints are projected in the bind pose, following the fabric as it bends.
const prints = label(1280, 256, (ctx) => {
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.translate(128 + 256 * i, 128)
    ctx.beginPath()
    ctx.arc(0, 0, 118, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = ['#163447', '#291633', '#f9e7c4', '#113e43', '#0a3043'][i]
    ctx.fillRect(-128, -128, 256, 256)
    ctx.lineWidth = 6
    ctx.strokeStyle = '#fff3d2'
    ctx.stroke()
    ctx.fillStyle = ['#ffa345', '#ff5363', '#be3036', '#ffbf66', '#58ecd6'][i]
    ctx.beginPath()
    ctx.arc(0, -35, i === 4 ? 45 : 63, 0, Math.PI * 2)
    ctx.fill()
    if (i === 1 || i === 4) {
      ctx.beginPath()
      for (let x = -112; x < 112; x++) ctx.lineTo(x, -21 - 28 * Math.cos(0.05 * x))
      ctx.stroke()
    } else {
      ctx.fillStyle = '#186180'
      ctx.beginPath()
      for (const [x, y] of [
        [-120, 10],
        [-59, -38],
        [-32, -11],
        [8, -69],
        [47, -22],
        [68, -40],
        [120, 18],
        [120, 35],
        [-120, 35],
      ])
        ctx.lineTo(x, y)
      ctx.fill()
    }
    ctx.fillStyle = i === 2 ? '#112839' : '#ffebc7'
    ctx.textAlign = 'center'
    ctx.font = 'italic 1000 37px Arial'
    ctx.fillText(['ALPINE', 'RIFT', 'SUMMIT', 'AURORA', 'CREW'][i], 0, 68, 156)
    ctx.restore()
  }
}).map
// 12 joint matrices followed by 6 colour / style entries.
export const stride = 54
export const capacity = 160
const rest = [
  [0, 0, 0],
  [0, 0.581, -0.013],
  ...[-1, 1].flatMap((s) => [
    [s * 0.087, 0, 0],
    [s * 0.087, -0.43, 0],
    [s * 0.087, -0.84, 0],
    [s * 0.179, 0.438, 0],
    [s * 0.179, 0.151, 0],
  ]),
]
// The bind pose is shared, so these inverse translations are shader constants.
const origins = rest.map((p) => 'vec3(' + p.map((v) => v.toFixed(3)).join(',') + ')').join(',')
function batch(scene, tier, style) {
  const limit = [36, 18, 12][tier]
  const values = new Float32Array(limit * stride * 4)
  const poses = new T.DataTexture(values, stride, limit, T.RGBAFormat, T.FloatType)
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      poses: { value: poses },
      faces: { value: faces },
      classic: { value: classic },
      wardrobe: { value: wardrobe },
      prints: { value: prints },
    })
    shader.vertexShader =
      `
   attribute vec4 rig;
   attribute vec3 fabric;
   uniform highp sampler2D poses;
   varying vec3 tint,coords;
   varying float tag;
   varying vec3 restPoint;
   flat varying vec4 expression;
   const vec3 bindPoints[12]=vec3[12](${origins});
   vec4 readPose(int column){return texelFetch(poses,ivec2(column,gl_InstanceID),0);}
   mat4 bone(int i){
     int j=i*4;
     mat4 b=mat4(readPose(j),readPose(j+1),readPose(j+2),readPose(j+3));
     b[3].xyz-=mat3(b)*bindPoints[i];
     return b;
   }
   ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
    mat4 pose=bone(int(rig.x));
    if(rig.z>0.)pose=pose*(1.-rig.z/255.)+bone(int(rig.y))*(rig.z/255.);
    vec3 objectNormal=mat3(pose)*normal;
    tag=rig.w;
    restPoint=position;
    expression=vec4(readPose(49).a,readPose(50).a,readPose(51).a,readPose(52).a);
    tint=readPose(48+int(tag)).rgb;
    coords=fabric;
    if(tag<.5){
      // Keep the shoulder under both the long and short sleeves at full flex.
      float shoulder=smoothstep(.305,.424,position.y)*(1.-smoothstep(.475,.52,position.y))*smoothstep(.08,.152,abs(position.x));
      restPoint.y-=.012*shoulder;
      restPoint.x*=1.-.045*shoulder;
      float face=readPose(48).a;
      tag=-face;
      if(fabric.z>.01){
        float jaw=smoothstep(.56,.89,fabric.y);
        restPoint.y-=jaw*expression.y*.008;
        restPoint.x*=1.+jaw*(fract(face*.618)-.5)*.25;
        restPoint.z+=.009*(fract(face*.382)-.5)*smoothstep(.09,.13,position.z);
      }else if(rig.x==6. && position.y<-.14 && readPose(53).a>.5){
        restPoint.x+=smoothstep(.14,.224,-position.y)*.045;
      }
    }
   `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=(pose*vec4(restPoint,1.)).xyz;')
    shader.fragmentShader =
      `
    varying vec3 tint,coords;
    varying float tag;
    varying vec3 restPoint;
    flat varying vec4 expression;
    uniform sampler2D faces,classic,wardrobe,prints;
   ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec3 dye=tint;
    if(tag<.5){
     if(coords.z>.01){
       float face=floor(-tag+.5);
       vec2 tile=vec2(mod(face,4.),floor(mod(face,16.)/4.));
       vec2 uv=coords.xy;
       // The two portrait sheets have different eye lines and mouth heights.
       float center=face<16.?.353:.397;
       vec2 e=vec2(abs(uv.x-.5)-.194,uv.y-center);
       float eye=1.-smoothstep(.7,1.,length(e*vec2(7.3,12.)));
       float lid=expression.x*eye;
       uv.y=mix(uv.y,center-.084+e.y*.24,lid);
       uv.x-=expression.z*.031*eye;
       vec2 mouth=vec2(uv.x-.5,uv.y-(face<16.?.737:.744));
       uv.y-=expression.y*mouth.y*.26*(1.-smoothstep(.35,1.,length(mouth*vec2(4.,7.))));
       uv=(tile+uv)*vec2(.25,face<16.?.25:.5);
       vec3 portrait=face>=16.?texture2D(classic,uv).rgb:texture2D(faces,uv).rgb;
       float crease=1.-smoothstep(.003,.014,abs(e.y-.029+e.x*e.x*1.45));
       portrait*=1.-lid*crease*.67;
       dye=mix(tint,mix(portrait,tint,.085),coords.z);
     }
     dye*=.76+.24*smoothstep(.48,.595,restPoint.y)+.17*(1.-smoothstep(.39,.48,restPoint.y));
    }else{
     vec2 fabricUV=coords.xy;
     if(tag<1.5){
       // Replace the source shirts' two stock logos with adjacent plain fabric.
       vec2 tile=floor(fabricUV*5.);
       vec2 uv=fract(fabricUV*5.);
       float slot=tile.x+5.*tile.y;
       if((slot==3.||slot==9.)&&distance(uv,vec2(.79,.23))<.085)fabricUV.x-=.024;
       if((slot==6.||slot==20.)&&distance(uv,vec2(.56,.173))<.085)fabricUV.y+=.025;
       if(slot==11.&&distance(uv,vec2(.55,.17))<.112)fabricUV.y+=.03;
     }
     vec4 sampleColor=texture2D(wardrobe,fabricUV);
     float value=dot(sampleColor.rgb,vec3(.27,.54,.19));
     if(tag>2.5 && tag<3.5){
       if(sampleColor.a<.39)discard;
       dye*=.23+1.22*value;
     }else{
       float lightness=tag<1.5?clamp(sqrt(value)*2.45,.16,1.46):clamp(sqrt(value)*2.06,.18,1.5);
       dye=mix(tint*lightness,sampleColor.rgb,.21);
       if(tag<1.5 && expression.w<4.5 && restPoint.z>.045){
         vec2 printUV=(restPoint.xy-vec2(0.,.334))/.205+.5;
         if(all(lessThan(abs(printUV-.5),vec2(.5)))){
           vec4 ink=texture2D(prints,vec2((printUV.x+expression.w)*.2,printUV.y));
           dye=mix(dye,ink.rgb,ink.a*.94);
         }
       }
       dye*=.77+.23*smoothstep(.0,.18,abs(restPoint.x))+.17*smoothstep(.13,.31,restPoint.y);
     }
    }
    diffuseColor.rgb*=dye;
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=dye*vec3(.14,.115,.1);
     outgoingLight+=vec3(.095,.071,.05)*edge*max(normal.y+.25,0.);
     if(tag<.5)outgoingLight=mix(outgoingLight,dye*.99,.31*coords.z);
     #include <opaque_fragment>
   `,
        )
  }
  const mesh = new T.InstancedMesh(unpack(style), material, limit)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return { mesh, values, poses, limit, tier }
}
export function wardrobeBatches(scene) {
  cursor = 0
  return Array.from({ length: styles * 3 }, (_, i) => batch(scene, i % 3, Math.floor(i / 3)))
}

// Attach these meshes to the animated chest or head, including the rider's
// parent transform. One instanced draw per type of accessory.
export function accessories(scene) {
  const charcoal = finish(0x171921),
    rim = finish(0x342229),
    zip = finish(0xa3a6af),
    canvas = finish(0x2e4459),
    tan = finish(0xdd9350)
  const pack = group(),
    badge = group(),
    glasses = group()
  oval(pack, canvas, 0, 0.274, -0.146, 0.151, 0.209, 0.088)
  oval(pack, charcoal, 0, 0.192, -0.199, 0.132, 0.12, 0.06)
  box(pack, tan, 0, 0.208, -0.257, 0.055, 0.041, 0.006)
  box(pack, zip, 0, 0.212, -0.261, 0.035, 0.009, 0.004)
  for (const side of [-1, 1]) {
    const x = side * 0.124
    pipe(
      pack,
      charcoal,
      [
        [x, 0.194, -0.174],
        [x, 0.464, -0.093],
        [x, 0.507, -0.005],
        [x, 0.45, 0.074],
        [x, 0.301, 0.115],
        [side * 0.173, 0.17, 0.015],
        [x, 0.141, -0.131],
      ],
      0.016,
      16,
    )
    box(pack, zip, x, 0.395, 0.094, 0.039, 0.032, 0.027)
    rod(badge, tan, [side * 0.078, 0.506, 0.047], [0, 0.344, 0.14], 0.006)
    oval(glasses, charcoal, side * 0.035, 0.003, 0.002, 0.035, 0.024, 0.008)
    oval(glasses, finish(0x152739), side * 0.035, 0.003, 0.005, 0.031, 0.02, 0.009)
    rod(glasses, rim, [side * 0.065, 0.009, 0.004], [side * 0.078, 0.001, -0.104], 0.0026)
  }
  rod(glasses, charcoal, [-0.012, 0.009, 0.006], [0.012, 0.009, 0.006], 0.003)
  box(badge, finish(0xfff4dd), 0, 0.314, 0.142, 0.078, 0.056, 0.007)
  box(badge, canvas, 0, 0.329, 0.147, 0.076, 0.012, 0.002)
  box(badge, charcoal, 0, 0.306, 0.147, 0.054, 0.005, 0.002)
  const soda = group(),
    cone = group(),
    phone = group(),
    watch = group()
  const milk = finish(0xfff0d4),
    peach = finish(0xfe8268),
    teal = finish(0x009d9b)
  drum(soda, peach, 0, 0, 0, 0.046, 0.14, 0.034)
  drum(soda, milk, 0, 0.012, 0, 0.044, 0.036, 0.041)
  drum(soda, milk, 0, 0.075, 0, 0.049, 0.014)
  rod(soda, teal, [0.01, 0.08, 0], [0.012, 0.161, -0.025], 0.004)
  drum(cone, tan, 0, 0, 0, 0.044, 0.145, 0.005)
  for (const y of [0.049, 0.058, 0.067]) hoop(cone, tan, 0, y, 0, 0.042, 0.003)
  oval(cone, milk, 0, 0.088, 0, 0.053)
  oval(cone, peach, 0.01, 0.145, 0, 0.048)
  box(phone, charcoal, 0, 0.041, 0, 0.079, 0.156, 0.012)
  box(phone, teal, 0, 0.041, -0.007, 0.071, 0.142, 0.002)
  box(phone, rim, -0.019, 0.095, 0.007, 0.031, 0.038, 0.004)
  for (const y of [0.087, 0.103]) oval(phone, zip, -0.021, y, 0.011, 0.007)
  for (const y of [0.055, 0.075, 0.095]) box(phone, milk, 0, y, -0.009, 0.051, 0.01, 0.001)
  drum(watch, charcoal, 0, 0, 0, 0.032, 0.033)
  box(watch, zip, 0.031, 0, 0, 0.008, 0.04, 0.039)
  box(watch, teal, 0.036, 0, 0, 0.003, 0.033, 0.031)
  const sets = [pack, badge, glasses, soda, cone, phone, watch].map((g) => {
    const source = weld(g).children.find((c) => c.isMesh)
    const mesh = new T.InstancedMesh(source.geometry, source.material, 48)
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  })
  const frame = new T.Matrix4(),
    offset = new T.Matrix4()
  return {
    reset() {
      for (const m of sets) m.count = 0
    },
    attach(p, world, b) {
      const start = b.mesh.count * stride * 4
      if (p.prop) {
        const m = sets[p.prop === 'soda' ? 3 : p.prop === 'cone' ? 4 : 5]
        frame.fromArray(b.values, start + 6 * 16).premultiply(world)
        frame.multiply(offset.makeTranslation(0.045, -0.326, 0.009))
        frame.multiply(offset.makeRotationX(p.prop === 'phone' ? 1.89 : 1.45))
        m.setMatrixAt(m.count++, frame)
      }
      if (!p.mount && p.id % 3 !== 1) {
        const m = sets[6]
        frame.fromArray(b.values, start + 11 * 16).premultiply(world)
        frame.multiply(offset.makeTranslation(0, -0.223, 0))
        m.setMatrixAt(m.count++, frame)
      }
      if (p.staff || (p.pack && !p.mount && p.style !== 3)) {
        const m = sets[p.staff ? 1 : 0]
        frame.fromArray(b.values, start).premultiply(world)
        m.setMatrixAt(m.count++, frame)
      }
      if (!p.staff && p.id % 5 === 2) {
        const m = sets[2],
          female = p.style % 2
        frame.fromArray(b.values, start + 16).premultiply(world)
        frame.multiply(offset.makeTranslation(0, female ? 0.086 : 0.095, female ? 0.111 : 0.129))
        m.setMatrixAt(m.count++, frame)
      }
    },
    upload() {
      for (const m of sets) {
        m.visible = m.count > 0
        m.instanceMatrix.needsUpdate = m.visible
      }
    },
  }
}
