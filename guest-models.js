import * as T from './assets/three.module.min.js'
import { group, box, rod, oval, finish, weld, pipe } from './models.js'

// Each outfit has three reductions of the same rig. Vertices carry two bone
// influences, a wardrobe material, texture coordinates and a portrait mask.
const raw = await fetch(new URL('./assets/visitors.bin', import.meta.url))
if (!raw.ok) throw Error('Missing visitor geometry')
const bytes = new DataView(await raw.arrayBuffer())
let cursor = 0
function unpack() {
  const vertices = bytes.getUint32(cursor, true),
    count = bytes.getUint32(cursor + 4, true)
  cursor += 8
  const xyz = new Float32Array(vertices * 3),
    rig = new Uint8Array(vertices * 4),
    tex = new Float32Array(vertices * 3)
  for (let i = 0; i < vertices; i++, cursor += 16) {
    for (let j = 0; j < 3; j++) xyz[3 * i + j] = bytes.getInt16(cursor + 2 * j, true) / 30000
    for (let j = 0; j < 4; j++) rig[4 * i + j] = bytes.getUint8(cursor + 6 + j)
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
function batch(scene, tier) {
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
    })
    shader.vertexShader =
      `
   attribute vec4 rig;
   attribute vec3 fabric;
   uniform highp sampler2D poses;
   varying vec3 tint,coords;
   varying float tag;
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
    tint=readPose(48+int(tag)).rgb;
    coords=fabric;
    if(tag<.5){
      float face=readPose(48).a;
      vec2 tile=vec2(mod(face,4.),floor(mod(face,16.)/4.));
      coords.xy=(tile+fabric.xy)*vec2(.25,face<16.?.25:.5);
      if(face>=16.)tag=-1.;
    }
   `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=(pose*vec4(position,1.)).xyz;')
    shader.fragmentShader =
      `
    varying vec3 tint,coords;
    varying float tag;
    uniform sampler2D faces,classic,wardrobe;
   ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec3 dye=tint;
    if(tag<.5){
     if(coords.z>.01){
       vec3 portrait=tag<-.5?texture2D(classic,coords.xy).rgb:texture2D(faces,coords.xy).rgb;
       dye=mix(tint,mix(portrait,tint,.085),coords.z);
     }
    }else{
     vec4 sampleColor=texture2D(wardrobe,coords.xy);
     float value=dot(sampleColor.rgb,vec3(.27,.54,.19));
     if(tag>2.5 && tag<3.5){
       if(sampleColor.a<.39)discard;
       dye*=.29+1.2*value;
     }else{
       float lightness=tag<1.5?clamp(sqrt(value)*2.45,.16,1.46):clamp(sqrt(value)*2.06,.18,1.5);
       dye=mix(tint*lightness,sampleColor.rgb,.21);
     }
    }
    diffuseColor.rgb*=dye;
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     outgoingLight+=dye*vec3(.22,.18,.16);
     if(tag<.5)outgoingLight=mix(outgoingLight,dye*.99,.38*coords.z);
     #include <opaque_fragment>
   `,
        )
  }
  const mesh = new T.InstancedMesh(unpack(), material, limit)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return { mesh, values, poses, limit, tier }
}
export function wardrobeBatches(scene) {
  cursor = 0
  return Array.from({ length: styles * 3 }, (_, i) => batch(scene, i % 3))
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
  const sets = [pack, badge, glasses].map((g) => {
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
