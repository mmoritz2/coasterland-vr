import * as T from './assets/three.module.min.js'
import { mesh } from './models.js'

// Eroded columns share one indexed surface. Vary each vertical rib and ledge
// independently so the same headland has a readable silhouette from above and below.
export function buildIslands(root, random, foam, scene) {
  const positions = [],
    indices = [],
    colors = []
  const tau = 2 * Math.PI,
    color = new T.Color()
  function spire(x, z, r, h, depth = r, detail = 12) {
    const first = positions.length / 3
    const ribs = Array.from({ length: detail }, () => 0.77 + 0.24 * random())
    const lean = (random() - 0.5) * 0.24
    const hue = 0.75 + random() * 0.53
    const sections = [
      [0, 1],
      [0.05, 0.89],
      [0.19, 0.68],
      [0.51, 0.58],
      [0.72, 0.54],
      [0.87, 0.36],
      [0.97, 0.26],
      [1, 0],
    ]
    sections.forEach(([y, radius], row) => {
      const ledge = 0.86 + 0.17 * random()
      for (let j = 0; j < detail; j++) {
        const a = (j * tau) / detail
        const w = ribs[j] * radius * ledge
        const v = y + (row && row < 7 ? 0.09 * (random() - 0.5) : 0)
        positions.push(x + r * (Math.cos(a) * w + lean * v), h * v, z + depth * Math.sin(a) * w)
        color
          .set(row >= 6 ? 0x6c7c77 : row === 0 ? 0x43989a : 0x485467)
          .multiplyScalar(hue * (0.72 + 0.36 * random()))
        colors.push(color.r, color.g, color.b)
        if (row) {
          const a = first + row * detail + j,
            b = first + row * detail + ((j + 1) % detail)
          indices.push(a - detail, a, b, b, b - detail, a - detail)
        }
      }
    })
  }
  // A ring of peaks encloses the bay without cutting through the return run.
  for (let j = 0; j < 112; j++) {
    const a = (j * tau) / 112
    const x = 1400 + Math.cos(a) * (1010 + random() * 520),
      z = 530 + Math.sin(a) * (2220 + random() * 500)
    spire(x, z, 175 + random() * 260, 115 + random() ** 2 * 625, 190 + random() * 190, 9)
  }
  for (let j = 0; j < 42; j++) {
    const z = -880 + 76 * j
    for (const x of [764 - random() * 202, 2030 + random() * 256]) {
      spire(x, z, 108 + random() * 126, 70 + random() ** 2 * 398, 118 + random() * 104)
    }
    if (z > 0 && z < 1690)
      spire(1438 + random() * 65, z, 65 + random() * 118, 48 + random() ** 2 * 204, 94 + random() * 90)
  }
  const time = { value: 0 }
  const streamMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { foam: { value: foam }, time, haze: { value: scene.fog.color } },
    vertexShader: `varying vec2 coord; varying float dist;
      void main(){
        coord=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        dist=length(p.xyz);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `uniform sampler2D foam; uniform float time; uniform vec3 haze;
      varying vec2 coord; varying float dist;
      void main(){
        float u=coord.x, v=coord.y;
        float t=time*.48;
        float n=texture2D(foam,vec2(u*3.,v*.45+t)).r;
        float spray=texture2D(foam,vec2(u*.94,v*.62+t*.39)).r;
        float edge=smoothstep(0.,.21,min(u,1.-u)+.19*(spray-.5));
        vec3 water=mix(vec3(.01,.25,.36),vec3(.72,1.,1.),n*.85+spray*.46);
        float a=edge*smoothstep(.03,.48,n+.32*spray)*smoothstep(0.,.11,1.-v);
        gl_FragColor=vec4(mix(water,haze,smoothstep(45.,1220.,dist)),a*.88*(1.-smoothstep(720.,1300.,dist)));
        #include <colorspace_fragment>
      }`,
  })
  // A cascade drops down the inner face of each gorge. The lip recedes
  // into the cliff and the foot flares out into the sea spray.
  function waterfall(x, z, side, h, width) {
    const sheet = new T.PlaneGeometry(1, 1, 8, 16)
    const pos = sheet.attributes.position,
      uv = sheet.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i) - 0.5,
        v = uv.getY(i)
      pos.setXYZ(
        i,
        x + side * (13 * v ** 6 - 7 * (1 - v) ** 7 + random() * 0.73),
        v * h,
        z + width * u * (1 + 0.46 * (1 - v) ** 4),
      )
    }
    mesh(root, sheet, streamMat)
  }
  for (const [x, z] of [
    [1050, 462],
    [1104, 1328],
    [1770, 1017],
    [1770, 198],
  ]) {
    for (const side of [-1, 1]) {
      for (let n = -4; n <= 4; n++) {
        const d = 62 + random() * 32
        const h = (1 - Math.abs(n) * 0.14) * (95 + 115 * random())
        spire(x + side * d, z + n * 42, 51, h, 74, 15)
        for (let k = 0; k < 4; k++)
          spire(
            x + side * (24 + random() * 20),
            z + n * 42 + random() * 28,
            13 + random() * 8,
            9 + random() * 44,
            25,
            8,
          )
      }
      for (const k of [-1, 1]) {
        const dz = z + 87 * k
        spire(x + side * 48, dz, 35, 139, 62, 14)
        waterfall(x + side * 19, dz, side, 118, 36)
      }
    }
  }
  const rock = new T.BufferGeometry()
  rock.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  rock.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  rock.setIndex(indices)
  rock.computeVertexNormals()
  const stone = new T.MeshLambertMaterial({ vertexColors: true, side: T.FrontSide })
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.grit = { value: foam }
    shader.vertexShader =
      'varying vec3 cliff;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncliff=position;')
    shader.fragmentShader =
      'uniform sampler2D grit; varying vec3 cliff;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 uv=vec2(cliff.z+cliff.x*.64,cliff.y);
      float shard=texture2D(grit,uv*vec2(.046,.009)).r;
      float lichen=texture2D(grit,uv*.010).r;
      float seam=texture2D(grit,vec2(uv.x*.009,uv.y*.045+lichen*.13)).r;
      diffuseColor.rgb*=.36+shard*seam*3.4;
      diffuseColor.rgb+=smoothstep(.61,.93,lichen)*vec3(.02,.10,.056);
      diffuseColor.rgb+=vec3(.05,.47,.46)*(1.-smoothstep(.0,3.+seam*2.,cliff.y));
    `,
      )
  }
  mesh(root, rock, stone)
  return (seconds) => {
    time.value = seconds
  }
}
