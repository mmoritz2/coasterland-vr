import * as T from './assets/three.module.min.js'

export function alpineValley(scene, renderer, park) {
  const loader = new T.TextureLoader()
  function photo(file) {
    const t = loader.load('assets/' + file, () => {
      renderer.shadowMap.needsUpdate = true
    })
    t.colorSpace = T.SRGBColorSpace
    return t
  }
  const sky = photo('alps.jpg'),
    haunted = photo('moonsky.webp')
  haunted.mapping = T.EquirectangularReflectionMapping
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = sky
  scene.environment = sky
  scene.environmentIntensity = 0.7
  scene.fog = new T.FogExp2(0xb1c9d8, 0.00148)
  const ambient = new T.HemisphereLight(0xd9eaff, 0x897256, 1.7)
  const sun = new T.DirectionalLight(0xffe5be, 2.65)
  sun.position.set(-310, 410, 300)
  sun.target.position.set(5, 0, 98)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -490, right: 490, top: 490, bottom: -490, near: 5, far: 1150 })
  sun.shadow.normalBias = 0.16
  sun.shadow.bias = -0.00012
  scene.add(ambient, sun, sun.target)
  // Static scenery is baked once per lighting change.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const grass = photo('grass.jpg')
  grass.wrapS = grass.wrapT = T.RepeatWrapping
  grass.repeat.set(128, 128)
  grass.anisotropy = 4
  // Undulating wooded foothills beyond the rides. Fade the far rim into the photographic valley.
  function elevation(x, z) {
    const d = Math.hypot(x, z - 75)
    // Keep the two outer launch and brake runs clear of the surrounding hills.
    const outerTracks = Math.hypot(
      Math.max(0, Math.abs(Math.abs(x) - 465) - 88),
      Math.max(0, Math.abs(z - 36) - 408),
    )
    const edge = Math.min(
      d,
      // Cut a shallow pass for the low rails and gates on Abyss's second drop.
      Math.hypot(2 * (x + 134), z - 492) + 390,
      Math.hypot(x - 255, z - 384) + 143,
      Math.hypot(x + 280, z + 106) + 199,
      outerTracks + 351,
      Math.hypot(x - 600, Math.max(0, Math.abs(z - 86) - 525)) + 322,
      Math.hypot(x + 650, z - 303) + 368,
    )
    const envelope = T.MathUtils.smoothstep(edge, 376, 574) * (1 - T.MathUtils.smoothstep(x, 808, 977))
    return (
      envelope *
        (48 + 17 * Math.sin(x * 0.031) + 10 * Math.cos(z * 0.048) + 6 * Math.sin(z * 0.09 + x * 0.074)) -
      8 * T.MathUtils.smoothstep(x, 957, 1005)
    )
  }
  const land = new T.PlaneGeometry(2304, 2304, 128, 128).rotateX(-Math.PI / 2)
  const points = land.attributes.position
  for (let i = 0; i < points.count; i++) points.setY(i, elevation(points.getX(i), points.getZ(i)))
  land.computeVertexNormals()
  // Bake the soft shade beneath trees into one channel of the ground.
  // This remains stable in stereo, including with dynamic shadows disabled.
  const resolution = 1536
  const shade = new Uint8Array(resolution * resolution).fill(255)
  const canopy = new T.DataTexture(shade, resolution, resolution, T.RedFormat)
  canopy.magFilter = T.LinearFilter
  canopy.minFilter = T.LinearMipmapLinearFilter
  canopy.generateMipmaps = true
  function cover(x, z, height) {
    const px = x + resolution / 2,
      py = z + resolution / 2,
      r = height * 0.43
    const x0 = Math.max(0, Math.floor(px - r)),
      x1 = Math.min(resolution - 1, Math.ceil(px + r))
    for (let j = Math.max(0, Math.floor(py - r)); j <= Math.min(resolution - 1, Math.ceil(py + r)); j++) {
      for (let i = x0; i <= x1; i++) {
        const u = 1 - ((i - px) ** 2 + (j - py) ** 2) / (r * r)
        if (u > 0) shade[j * resolution + i] = Math.min(shade[j * resolution + i], 255 - 177 * u * u)
      }
    }
  }
  const turf = new T.MeshLambertMaterial({ map: grass, color: 0x92bd87, transparent: true })
  turf.onBeforeCompile = (shader) => {
    shader.uniforms.canopyShade = { value: canopy }
    const decl = 'varying vec2 valleyXZ;\n'
    shader.vertexShader =
      decl +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvalleyXZ=position.xz;')
    shader.fragmentShader =
      decl +
      'uniform sampler2D canopyShade;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec2 woodland=valleyXZ/1536.+.5;
      float shade=texture2D(canopyShade,woodland).r;
      vec3 detail=texture2D(map,mat2(.73,-.39,.39,.73)*vMapUv*.232).rgb;
      diffuseColor.rgb*=mix(vec3(1.),clamp(vec3(.51)+detail*3.6,.52,1.43),.65)*shade;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   diffuseColor.a*=1.-smoothstep(958.,1110.,length(valleyXZ));
   #include <opaque_fragment>`,
        )
  }
  const floor = new T.Mesh(land, turf)
  floor.renderOrder = -1
  floor.receiveShadow = true
  park.add(floor)

  const lakeCenter = new T.Vector3(88, 0.25, 350)
  const lake = new T.Mesh(
    new T.CircleGeometry(1, 100),
    new T.ShaderMaterial({
      uniforms: { sky: { value: sky }, time: { value: 0 }, tint: { value: new T.Color(0xffffff) } },
      vertexShader: `varying vec3 world;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `uniform sampler2D sky;uniform float time;uniform vec3 tint; varying vec3 world;
    void main(){
      vec3 eye=normalize(cameraPosition-world);
      vec2 uv=world.xz;
      float phase=sin(uv.x*1.6+sin(uv.y*2.1)+time)+cos(uv.y*3.4+sin(uv.x)-time*.72);
      vec3 n=normalize(vec3(phase*.047,1.,.038*sin(uv.y*8.+phase*3.+time)));
      vec3 dir=reflect(-eye,n);dir.y=max(.055,dir.y);
      vec3 cloud=texture2D(sky,vec2(atan(dir.z,dir.x)*.159155+.5,asin(clamp(dir.y,0.,1.))*.31831+.5)).rgb;
      float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      vec3 water=mix(vec3(.003,.18,.202),cloud,.1+.59*fresnel);
      water+=1.6*pow(max(0.,dot(dir,normalize(vec3(-.6,.65,.42)))),340.);
      gl_FragColor=vec4(mix(tint*water,vec3(.32,.38,.41),smoothstep(130.,720.,distance(world,cameraPosition))*.68),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  lake.rotation.x = -Math.PI / 2
  lake.scale.set(124, 93, 1)
  lake.position.copy(lakeCenter)
  park.add(lake)

  // A lightweight crossed-plane forest. Keep all branches outside track and path clearances.
  const pineMat = new T.MeshBasicMaterial({ map: photo('pines.webp'), side: T.DoubleSide, alphaTest: 0.42 })
  const trees = new T.InstancedMesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), pineMat, 17800)
  const stones = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 0.96, flatShading: true }),
    350,
  )
  const obj = new T.Object3D()
  const tint = new T.Color()
  function plant(blocked, rand, obstacle) {
    for (let i = 0; i < 350; i++) {
      const a = rand(0, Math.PI * 2),
        r = rand(0.985, 1.025)
      obj.position.set(88 + 124 * r * Math.cos(a), -0.28, 350 + 93 * r * Math.sin(a))
      obj.rotation.set(rand(0, 1), a, rand(0, 0.5))
      obj.scale.set(rand(1, 3), rand(0.7, 1.7), rand(0.9, 2.6))
      obj.updateMatrix()
      stones.setMatrixAt(i, obj.matrix)
      stones.setColorAt(i, tint.setScalar(rand(0.12, 0.42)))
    }
    stones.castShadow = stones.receiveShadow = true
    park.add(stones)
    let k = 0
    function pine(x, z) {
      const h = rand(7, 18),
        angle = rand(0, 3.14)
      cover(x, z, h)
      obstacle(x, z, 0.42 + h * 0.056)
      obj.scale.set(h * 0.94, h, 1)
      obj.position.set(x, elevation(x, z) - 0.2, z)
      tint.setScalar(rand(0.55, 1.04))
      for (const a of [angle, angle + Math.PI / 2]) {
        obj.rotation.set(0, a, 0)
        obj.updateMatrix()
        trees.setMatrixAt(k, obj.matrix)
        trees.setColorAt(k++, tint)
      }
    }
    for (let i = 0; i < 9000 && k < 9200; i++) {
      const x = rand(-535, 560),
        z = rand(-388, 590)
      if (Math.hypot(x, z - 75) > 570 || Math.hypot((x - 88) / 124, (z - 350) / 93) < 1.04 || blocked(x, z))
        continue
      pine(x, z)
    }
    // A narrow forest corridor around the two outermost drops.
    for (let i = 0; i < 6000 && k < 17800; i++) {
      const east = i % 3 !== 0
      const x = east ? rand(536, 735) : rand(-762, -542)
      const z = east ? rand(-563, 696) : rand(-370, 648)
      if (Math.abs(x - 600) < 12 || blocked(x, z)) continue
      pine(x, z)
    }
    canopy.needsUpdate = true
    trees.count = k
    trees.castShadow = true
    park.add(trees)
  }
  const normalColor = new T.Color()
  let normalFog
  function light(mode, eclipse) {
    const spooky = mode === 'fright'
    scene.background = spooky ? haunted : sky
    scene.backgroundRotation.y = spooky ? (eclipse ? -1.78 : -0.33) : 0
    lake.material.uniforms.sky.value = scene.background
    scene.fog.density = spooky ? 0.0043 : 0.00148
    const night = mode === 'night',
      gold = mode === 'gold'
    sun.color.set(night ? 0xff827c : gold ? 0xffba75 : 0xffe8ce)
    sun.intensity = night ? 0.92 : gold ? 3.35 : 2.8
    ambient.color.set(night ? 0x929aff : gold ? 0xbad7ff : 0xe1edff)
    ambient.intensity = night ? 1.12 : 1.75
    scene.backgroundIntensity = night ? 0.18 : gold ? 0.87 : 1
    scene.environmentIntensity = night ? 0.22 : 0.72
    scene.fog.color.set(night ? 0x575582 : gold ? 0xcfc4b9 : 0xb7cddd)
    pineMat.color.set(night ? 0x7174c0 : gold ? 0xffd4aa : 0xffffff)
    lake.material.uniforms.tint.value.set(night ? 0x7764ae : gold ? 0xffc99c : 0xffffff)
    if (spooky) {
      sun.color.set(0xff7c53)
      sun.intensity = 1.78
      ambient.color.set(0x9695ff)
      ambient.intensity = 1.35
      scene.backgroundIntensity = 0.89
      scene.environmentIntensity = 0.32
      scene.fog.color.set(0x392f63)
      pineMat.color.set(0x484179)
      lake.material.uniforms.tint.value.set(0xada2ff)
    }
    normalColor.copy(scene.fog.color)
    normalFog = scene.fog.density
    renderer.shadowMap.needsUpdate = true
  }
  return {
    plant,
    light,
    altitude: (aboveSea, y) => {
      if (aboveSea) scene.fog.color.set(scene.background === haunted ? 0x875f89 : 0xadd4e9)
      else scene.fog.color.copy(normalColor)
      if (normalFog)
        scene.fog.density = aboveSea
          ? T.MathUtils.lerp(0.00112, 0.00051, T.MathUtils.smoothstep(y, 80, 1000))
          : normalFog
    },
    update: (t) => {
      lake.material.uniforms.time.value = t
    },
  }
}

// Merge static components in their own parent space to keep draw calls down on headsets.
export function batch(parent, exclude = new Set()) {
  const groups = new Map()
  for (const mesh of parent.children) {
    if (
      mesh.userData.dynamic ||
      !mesh.isMesh ||
      mesh.isInstancedMesh ||
      mesh.material.map ||
      exclude.has(mesh) ||
      !mesh.geometry.index ||
      mesh.material.isShaderMaterial
    )
      continue
    const key = mesh.material.uuid
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(mesh)
  }
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue
    const positions = [],
      normals = [],
      indices = []
    for (const mesh of meshes) {
      mesh.updateMatrix()
      const g = mesh.geometry.clone().applyMatrix4(mesh.matrix)
      const base = positions.length / 3
      for (const v of g.attributes.position.array) positions.push(v)
      for (const v of g.attributes.normal.array) normals.push(v)
      for (const i of g.index.array) indices.push(base + i)
      parent.remove(mesh)
      g.dispose()
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geo.setIndex(indices)
    const merged = new T.Mesh(geo, meshes[0].material)
    merged.castShadow = meshes.some((m) => m.castShadow)
    merged.receiveShadow = true
    parent.add(merged)
  }
}
