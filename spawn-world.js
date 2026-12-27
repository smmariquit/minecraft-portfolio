// Generic grain, masonry, and foliage patterns, drawn from scratch.
function surfaceAtlas(T) {
  const size = 16
  const bytes = new Uint8Array(size * size * 8 * 4)
  let seed = 1875
  const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let tile = 0; tile < 8; tile++) {
    for (let y = 0; y < size; y++) {
      const streak = noise()
      for (let x = 0; x < size; x++) {
        let shade = 252 - noise() * 70
        const border = x===0 || y===0 || x===15 || y===15
        const joint = (x + (y & 8)) % 16 === 0
        if (tile === 1) shade -= y % 8 === 0 || joint ? 106 : 0
        if (tile === 2) shade -= y % 4 === 0 ? 87 : streak * 46
        if (tile === 3) shade -= Math.sin(x * 1.67 + Math.sin(y / 5)) * 33 + 30
        if (tile === 4) shade -= noise() * 106 + (x%3 === 0 && y%3 === 0 ? 48 : 0)
        if (tile === 5) shade -= y%6 === 0 && noise() > .6 ? 0 : 35
        if (tile === 6) shade = border ? 54 : x===1 || y===1 || x===14 || y===14 ? 132 : 225+noise()*30
        if (tile === 7) shade -= noise() * 93
        if (tile < 4 && border) shade *= .73
        const at = 4 * (tile * size + x + y * size * 8)
        bytes[at] = shade
        bytes[at+1] = tile===4 || tile===7 ? Math.min(255,shade*(.86+.18*noise())) : shade
        bytes[at+2] = tile===6 && !border ? shade*.79 : shade
        bytes[at+3] = tile===4 && noise()<.09 ? 0 : 255
      }
    }
  }
  const map = new T.DataTexture(bytes, size * 8, size)
  map.magFilter = T.NearestFilter
  map.minFilter = T.NearestMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

const dyes = {
  white:0xfff6df, orange:0xe4782f, magenta:0xc84498, light_blue:0x71c5df,
  yellow:0xffcf35, lime:0x8fc83c, pink:0xf394ad, gray:0x52515a,
  light_gray:0xb8af9e, cyan:0x238b9a, purple:0x8f48b6, blue:0x335498,
  brown:0x83532f, green:0x527333, red:0xbf4131, black:0x302d35
}
const surfaces = [
  [/sea_lantern/, 0xcefffb, 6],
  [/glowstone|shroomlight|lantern|torch|lava|end_rod|froglight/, 0xffd581, 6],
  [/cherry_leaves|pink_petals/, 0xffbdd4, 4],
  [/spruce_leaves/, 0x327459, 4],
  [/leaves|vine|bamboo|fern/, 0x61b14c, 4],
  [/grass|moss_block|moss_carpet|azalea/, 0x96cd55, 7],
  [/dirt_path/, 0xcda463, 7],
  [/dirt|farmland|mud|podzol/, 0x976243, 7],
  [/water|bubble_column/, 0x34a3cc, 5],
  [/red_sandstone/, 0xd17843, 7],
  [/netherite/, 0x514a51, 0],
  [/snow|quartz|calcite/, 0xfff6e1, 0],
  [/sand|end_stone/, 0xf8dca4, 0],
  [/deepslate|blackstone/, 0x524d56, 1],
  [/obsidian|coal_block/, 0x302937, 0],
  [/nether_brick/, 0x693638, 1],
  [/stone_brick|stone_tile/, 0xa89f97, 1],
  [/brick|terracotta/, 0xb86044, 1],
  [/granite/, 0xc48868, 7],
  [/diorite/, 0xd9d5ce, 7],
  [/cobblestone|gravel/, 0x958e8a, 7],
  [/stone|andesite|smooth_basalt/, 0xaaa7aa, 0],
  [/dark_oak|chest|barrel/, 0x71462c, 2],
  [/spruce/, 0x96603a, 2],
  [/birch/, 0xe6c388, 2],
  [/jungle/, 0xb87648, 2],
  [/mangrove|crimson/, 0x923b34, 2],
  [/acacia|copper/, 0xd77642, 2],
  [/oak|wood|planks|bookshelf|crafting|fence/, 0xca9455, 2],
  [/prismarine|oxidized|warped/, 0x589d92, 1],
  [/glass|ice/, 0xc5e6eb, 6],
  [/gold|honey/, 0xf8bb3d, 0],
  [/iron|anvil|chain/, 0x696169, 0],
  [/purpur|amethyst/, 0xb887cc, 0],
  [/poppy|tulip|rose|mushroom/, 0xec513a, 4],
  [/dandelion|sunflower/, 0xffcf49, 4]
]
const cube = [0,0,0,1,1,1]
const side = {north:[0,0,0,1,1,.5],south:[0,0,.5,1,1,1],west:[0,0,0,.5,1,1],east:[.5,0,0,1,1,1]}

function describe(T, {name, properties:p = {}}) {
  if (/^(air|cave_air|void_air|barrier|light|structure_void)$/.test(name)) return null
  const dye = name.match(/^([a-z_]+)_(?:wool|terracotta|concrete(?:_powder)?|carpet|stained_glass(?:_pane)?|bed|banner|candle|shulker_box)$/)
  const [, color, tile] = surfaces.find(([pattern]) => pattern.test(name)) || [null,0xb59672,0]
  const tint = new T.Color(dyes[dye?.[1]] ?? color)
  const bark = /_(log|wood|stem)$/.test(name) && !name.startsWith('stripped')
  if (bark) tint.multiplyScalar(.5)
  const water = /^(water|bubble_column)$/.test(name)
  const glass = /glass|^ice$/.test(name)
  const foliage = /^(short_grass|grass|tall_grass|fern|large_fern|vine|seagrass|sugar_cane|dead_bush|poppy|dandelion|sunflower|cornflower|peony|lilac|rose_bush|allium|oxeye_daisy|.*tulip|.*sapling|.*orchid|.*roots|.*mushroom|wheat)$/.test(name)
  const boxes = []
  const top = p.half === 'top'
  if (/candle$|flower_pot|potted_|_button$|sea_pickle/.test(name)) boxes.push([.33,0,.33,.67,.43,.67])
  else if (/wire$|tripwire$|_fan$/.test(name)) boxes.push([0,0,0,1,.05,1])
  else if (foliage) boxes.push([.1,0,.48,.9,.88,.52], [.48,0,.1,.52,.88,.9])
  else if (name.endsWith('_slab') && p.type !== 'double') boxes.push(p.type === 'top' ? [0,.5,0,1,1,1] : [0,0,0,1,.5,1])
  else if (name.endsWith('_stairs')) {
    const s = [...side[p.facing || 'north']]
    s[top ? 4 : 1] = .5
    boxes.push(top ? [0,.5,0,1,1,1] : [0,0,0,1,.5,1], s)
  } else if (/_pane$|_fence$|_wall$|iron_bars/.test(name)) {
    const radius = name.endsWith('_wall') ? .25 : name.endsWith('_fence') ? .125 : .045
    const a = .5 - radius, b = .5 + radius
    boxes.push([a,0,a,b,1,b])
    for (const dir in side) {
      if (!['true','low','tall',true].includes(p[dir])) continue
      const [x,,z,X,,Z] = side[dir]
      const arm = [X-x === 1 ? a : x,0,Z-z === 1 ? a : z,X-x === 1 ? b : X,1,Z-z === 1 ? b : Z]
      if (name.endsWith('_fence')) {
        for (const y of [.35,.75]) boxes.push([arm[0],y,arm[2],arm[3],y+.15,arm[5]])
      } else boxes.push(arm)
    }
  } else if (/carpet|_plate$|rail|lily_pad|pink_petals/.test(name)) boxes.push([0,0,0,1,.0625,1])
  else if (name === 'snow') boxes.push([0,0,0,1,+p.layers/8,1])
  else if (name === 'dirt_path' || name === 'farmland') boxes.push([0,0,0,1,.9375,1])
  else if (/torch|chain|rod$|bamboo$/.test(name)) boxes.push([.435,0,.435,.565,1,.565])
  else if (/^(soul_)?lantern$/.test(name)) boxes.push([.29,.2,.29,.71,.8,.71])
  else if (/trapdoor|door$|sign$|banner$|ladder/.test(name)) {
    if (name.endsWith('trapdoor') && p.open !== 'true') boxes.push(top ? [0,.82,0,1,1,1] : [0,0,0,1,.18,1])
    else if (p.facing === 'east' || p.facing === 'west') boxes.push([.42,0,0,.58,1,1])
    else boxes.push([0,0,.42,1,1,.58])
  } else boxes.push(cube)
  return {name, boxes, water, glass, solid:boxes[0] === cube && !water && !glass,
    pass:foliage || /torch|sign$|banner$|chain|lantern$|door$/.test(name),
    tint, tile:bark ? 3 : tile}
}

function meshTile(T,data,pad) {
  // The export stores size in x,z,y order and locations in x,y,z.
  const {size:[w,d,h],runs} = data
  const layer = w*d
  const palette = data.palette.map(entry => describe(T,entry))
  const ids = new Uint16Array(layer*h)
  let offset = 0
  for (let i=0; i<runs.length; i+=2) {
    ids.fill(runs[i], offset, offset + runs[i+1])
    offset += runs[i+1]
  }
  if (offset !== ids.length) throw new Error('Incomplete spawn data')
  // Bake an amber light field instead of paying for a point light per lantern.
  const glow = new Uint8Array(ids.length)
  for (let i=0;i<ids.length;i++) {
    const lamp = palette[ids[i]]
    if (lamp?.tile !== 6 || lamp.glass || lamp.name==='lava') continue
    const x=i%w, y=Math.floor(i/layer), z=Math.floor(i/w)%d
    for (let yy=Math.max(0,y-4);yy<=Math.min(y+5,h-1);yy++)
      for (let zz=Math.max(0,z-4);zz<=Math.min(z+5,d-1);zz++)
        for (let xx=Math.max(0,x-4);xx<=Math.min(x+5,w-1);xx++) {
          const dist = (xx-x-.5)**2 + (yy-y-.5)**2 + (zz-z-.5)**2
          if (dist>22) continue
          const j = xx+w*zz+layer*yy
          glow[j] = Math.max(glow[j],255*(1-dist/22)**3)
        }
  }
  const chunks = []
  const stone = 0, glass = 1, water = 2, bright = 3
  const dirt = new T.Color(0x9d754e)
  const batches = new Map()
  function flush(material) {
    const batch = batches.get(material)
    if (batch?.indices.length) {
      chunks.push({material, indices:new Uint16Array(batch.indices), positions:new Uint16Array(batch.positions),
        glow:new Uint8Array(batch.glow), normals:new Int8Array(batch.normals), colors:new Uint8Array(batch.colors), uv:new Uint8Array(batch.uv)})
    }
    batches.set(material,{indices:[],positions:[],normals:[],colors:[],uv:[],glow:[]})
    return batches.get(material)
  }
  const dimensions = [w,h,d]
  // Trace sunlight once per exposed face. No shadow maps on mobile.
  function daylight(x,y,z) {
    for (let k=1;k<40;k++) {
      const xx = Math.floor(x + k*.56), yy = Math.floor(y+k), zz = Math.floor(z + k*.43)
      if (xx>=w || yy>=h || zz>=d) break
      if (palette[ids[xx + w*zz + layer*yy]]?.solid) return .385
    }
    return 1
  }
  const strides = [1,layer,w]
  const corners = [[0,0],[1,0],[1,1],[0,1]]
  const point = [0,0,0]
  const normal = [0,0,0]
  const opaque = i => palette[ids[i]]?.solid ? 1 : 0
  for (let i = 0; i < ids.length; i++) {
    const block = palette[ids[i]]
    if (!block) continue
    const x = i%w, y = Math.floor(i/layer), z = Math.floor(i/w)%d
    if (x<pad || x>=w-pad || z<pad || z>=d-pad) continue
    if (block.solid && opaque(i-1) && opaque(i+1) && opaque(i-w) && opaque(i+w)
        && opaque(i-layer) && opaque(i+layer)) continue
    const coords = [x,y,z]
    const material = block.water ? water : block.glass ? glass : block.tile === 6 ? bright : stone
    let batch = batches.get(material) || flush(material)
    const variation = .82 + ((x*47 + z*19 + y*41)%13)*.015
    for (const b of block.boxes) {
      for (let face=0; face<6; face++) {
        const a = face%3, positive = face>=3, sign = positive ? 1 : -1
        const outside = b[face] === (positive ? 1 : 0)
        const adjacent = i + sign*strides[a]
        if (outside) {
          const edge = coords[a]+sign
          if ((edge<0 || edge>=dimensions[a]) && !(a===1 && positive)) continue
          const neighbor = palette[ids[adjacent]]
          if (neighbor && (neighbor.solid || (block.water && neighbor.water) || (block.glass && neighbor.glass))) continue
        }
        if (batch.positions.length >= 3*60000) batch = flush(material)
        const base = batch.positions.length/3
        if (positive) batch.indices.push(base,base+1,base+2,base,base+2,base+3)
        else batch.indices.push(base,base+2,base+1,base,base+3,base+2)
        const u = (a+1)%3, v = (a+2)%3
        point[a] = coords[a]+b[face]
        normal[a] = sign*127
        const sunlit = material === stone ? daylight(x+(b[0]+b[3])/2,y+b[4]-.01,z+(b[2]+b[5])/2) : 1
        const tint = block.name === 'grass_block' && face !== 4 ? dirt : block.tint
        for (const [s,t] of corners) {
          point[u] = coords[u]+b[u+3*s]
          point[v] = coords[v]+b[v+3*t]
          batch.positions.push(point[0]*128,point[1]*128,point[2]*128)
          batch.normals.push(normal[0],normal[1],normal[2])
          if (material===stone) batch.glow.push(glow[Math.round(point[0])+w*Math.round(point[2])+layer*Math.round(point[1])] || 0)
          const dx = (s*2-1)*strides[u], dz = (t*2-1)*strides[v]
          const occlusion = b === cube && material === stone ?
            opaque(adjacent+dx)+opaque(adjacent+dz)+opaque(adjacent+dx+dz) : 0
          const k = 255 * variation * sunlit * (1 - occlusion*.19)
          batch.colors.push(tint.r*k,tint.g*k,tint.b*k)
          const horizontal = a===0 ? t : s, vertical = a===0 ? s : t
          batch.uv.push(Math.round((block.tile+.035+horizontal*.93)*255/8),Math.round((.035+vertical*.93)*255))
        }
        normal[a] = 0
      }
    }
  }
  for (const material of batches.keys()) flush(material)
  return {ids, chunks}
}

// Both the sky and its reflection use the same world-space ray.
const atmosphere = `
uniform vec3 horizon, zenith, glowColor, sunRay;
uniform bool shadersOn;
vec3 skyLight(vec3 ray) {
  float elevation = max(ray.y, 0.);
  vec3 sky = mix(horizon, zenith, sqrt(elevation));
  if (!shadersOn || elevation < .001) return sky;
  float alignment = max(0., dot(sunRay,ray));
  sky += glowColor * (.42*pow(alignment, 10.) + .78*pow(alignment, 80.));
  vec3 right = normalize(cross(vec3(0.,1.,0.), sunRay));
  vec2 disc = vec2(dot(ray,right),dot(ray,cross(sunRay,right)));
  if (alignment > .98 && max(abs(disc.x),abs(disc.y)) < .049) sky = 2.5*glowColor;
  vec2 plane = (ray.xz * (210.-cameraPosition.y) / max(elevation,.04) + cameraPosition.xz) / 12.;
  vec2 tile = floor(plane);
  vec2 cell = floor(tile * vec2(.25,.5));
  float density = fract(sin(dot(cell,vec2(57.7,21.1))) * 1739.37);
  float edge = fract(sin(dot(tile,vec2(11.9,47.7))) * 184.51);
  float cover = smoothstep(.79,.86,density + edge*.21);
  vec3 cloud = mix(horizon,glowColor,.14) * (.74 + edge*.1 + .43*elevation);
  return mix(sky, cloud, cover * smoothstep(.05,.31,elevation) * step(cameraPosition.y,210.) * .8);
}`

function materials(T,sky) {
  const map = surfaceAtlas(T)
  const opaque = new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.45})
  opaque.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float glow; varying float lightField;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlightField = glow;')
    shader.fragmentShader = 'varying float lightField;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance += lightField * (diffuseColor.rgb + 0.05) * vec3(1.15,0.55,0.13);')
  }
  const water = new T.MeshPhongMaterial({map,vertexColors:true,transparent:true,opacity:.78,specular:0x517b94,shininess:18})
  water.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,sky)
    shader.vertexShader = 'varying vec3 surface;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsurface = (modelMatrix * vec4(position,1.)).xyz;')
    shader.fragmentShader = atmosphere + '\nvarying vec3 surface;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',`
      if (shadersOn && cameraPosition.y > surface.y) {
        vec3 N = inverseTransformDirection(normal,viewMatrix);
        if (N.y > .95) {
          vec2 p = floor(surface.xz*8.)*.125;
          N.xz = .045*sin(p*5. + sin(p.yx*2.)) + .025*cos(p.yx*15.);
          vec3 v = normalize(surface-cameraPosition);
          float fresnel = pow(1.-clamp(dot(-v,N),0.,1.),3.);
          outgoingLight = mix(outgoingLight,skyLight(reflect(v,normalize(N))),.08+.64*fresnel);
        }
      }
      #include <opaque_fragment>`)
  }
  return [
    opaque,
    new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,opacity:.36,depthWrite:false}),
    water,
    new T.MeshBasicMaterial({map,vertexColors:true})
  ]
}

function addTile(T,group,materials,{size:[w,d,h],palette:entries},{chunks,ids}) {
  for (const part of chunks) {
    const geometry = new T.BufferGeometry()
    geometry.setIndex(new T.BufferAttribute(part.indices,1))
    if (part.glow.length) geometry.setAttribute('glow',new T.BufferAttribute(part.glow,1,true))
    geometry.setAttribute('position',new T.BufferAttribute(part.positions,3))
    geometry.setAttribute('normal',new T.BufferAttribute(part.normals,3,true))
    geometry.setAttribute('color',new T.BufferAttribute(part.colors,3,true))
    geometry.setAttribute('uv',new T.BufferAttribute(part.uv,2,true))
    const mesh = new T.Mesh(geometry,materials[part.material])
    mesh.castShadow = part.material === 0
    mesh.receiveShadow = part.material !== 3
    mesh.scale.setScalar(1/128)
    group.add(mesh)
  }
  const palette = entries.map(entry=>describe(T,entry))
  const layer = w*d
  function at(x,y,z) {
    return palette[ids[x+w*z+layer*y]]
  }
  function ground(x,z,y,below=false) {
    if (x<0 || z<0 || x>=w || z>=d) return null
    const bx = Math.floor(x), bz = Math.floor(z)
    const fx = x-bx, fz = z-bz
    let ceiling = Infinity
    for (let level=Math.min(h-1,Math.floor(y+3)); level>=(below ? 0 : Math.max(0,Math.floor(y-4))); level--) {
      const block = at(bx,level,bz)
      if (!block || block.pass) continue
      let bottom = Infinity, top = -Infinity
      for (const b of block.boxes) {
        if (fx<b[0] || fz<b[2] || fx>b[3] || fz>b[5]) continue
        bottom = Math.min(bottom,level+b[1])
        top = Math.max(top,level+b[4])
      }
      if (top === -Infinity) continue
      if (below && top <= y+.001) return top
      if (!below && top <= y+1.01) return ceiling-top >= 1.8 ? top : null
      ceiling = bottom
    }
    return null
  }
  return ground
}

function lighting(T,scene) {
  scene.background = new T.Color(0xddebf7)
  scene.fog = new T.Fog(0xddebf7,28,78)
  const sky = new T.SphereGeometry(94,32,24)
  const horizon = new T.Color(), zenith = new T.Color()
  const uniforms = {
    horizon:{value:horizon}, zenith:{value:zenith},
    sunRay:{value:new T.Vector3()}, glowColor:{value:new T.Color()},
    shadersOn:{value:false}
  }
  const dome = new T.Mesh(sky,new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 viewRay;
      void main(){
        viewRay = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 viewRay;
      void main(){
        gl_FragColor = vec4(skyLight(normalize(viewRay)),1.);
        #include <colorspace_fragment>
      }`
  }))
  dome.frustumCulled = false
  dome.onBeforeRender = function (_, scene, camera) { this.matrixWorld.copyPosition(camera.matrixWorld) }
  dome.renderOrder = -1
  dome.raycast = () => {}
  const stars = []
  for (let i=1;i<=950;i++) {
    const height = Math.abs(Math.sin(i*12.531)*43758.54)%1
    const radius = 90*Math.sqrt(1-height*height)
    stars.push(radius*Math.cos(i*7),90*height,radius*Math.sin(i*7))
  }
  const dots = new T.BufferGeometry()
  dots.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  const night = new T.Points(dots,new T.PointsMaterial({color:0xfff2d7,size:1.7,sizeAttenuation:false,transparent:true,depthWrite:false,fog:false}))
  night.frustumCulled = false
  night.onBeforeRender = dome.onBeforeRender
  night.raycast = dome.raycast
  night.visible = false
  scene.add(dome,night)
  const sun = new T.DirectionalLight(0xffe3c6,2.77)
  sun.position.set(42,75,32)
  const diffuse = new T.HemisphereLight(0xdbeeff,0xffdbc7,1.86)
  scene.add(diffuse,sun,sun.target)
  const phone = globalThis.matchMedia?.('(pointer: coarse)').matches
  const shadow = sun.shadow
  shadow.autoUpdate = false
  shadow.mapSize.setScalar(2048)
  Object.assign(shadow.camera,{left:-96,right:96,top:96,bottom:-96,near:.5,far:440})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias = .065
  shadow.bias = -.00025
  const setTime = (time,shaders=uniforms.shadersOn.value) => {
    uniforms.shadersOn.value = shaders
    const daylight = Math.max(0,Math.min(1,.5 - 1.6*Math.cos(time*2*Math.PI)))
    night.visible = daylight < .65
    night.material.opacity = Math.max(0,.8-daylight*1.25)
    const sunset = 4 * daylight * (1-daylight)
    const morning = time<.5
    sun.intensity = daylight*2.77
    sun.color.setHex(0xffe3c6).lerp(new T.Color(morning?0xffaa93:0xff7b36),sunset)
    diffuse.intensity = .48 + 1.38*daylight
    diffuse.color.setHex(0x839ad3).lerp(new T.Color(0xdbeeff),daylight)
    horizon.setHex(0x18223f).lerp(new T.Color(0xfcecd9),daylight).lerp(new T.Color(morning?0xffcebf:0xff9865),sunset)
    zenith.setHex(0x070b20).lerp(new T.Color(0x4c9ade),daylight)
    if (morning) zenith.lerp(new T.Color(0x709fd4),sunset*.62)
    if (shaders) {
      sun.intensity *= 1.44
      diffuse.intensity *= .86
      diffuse.color.lerp(new T.Color(0x9dbbff),.42*daylight)
      zenith.lerp(new T.Color(0x246bd1),.56*daylight)
      horizon.lerp(new T.Color(0xa5dafa),.73*daylight*(1-sunset))
    }
    uniforms.sunRay.value.set(morning?-1:1,.22+1.55*(1-sunset),.76-1.93*sunset).normalize()
    sun.castShadow = shaders && !phone && daylight>0
    sun.position.copy(sun.target.position).addScaledVector(uniforms.sunRay.value,215)
    shadow.needsUpdate = true
    uniforms.glowColor.value.setHex(0x6787cb).lerp(sun.color,Math.min(1,daylight*3.))
    scene.fog.color.copy(horizon).lerp(zenith,.27)
    scene.background.copy(scene.fog.color)
  }
  setTime.uniforms = uniforms
  setTime.refreshShadow = (x,z) => {
    sun.target.position.set(x,76,z)
    sun.position.copy(sun.target.position).addScaledVector(uniforms.sunRay.value,215)
    shadow.needsUpdate = true
  }
  setTime.dispose = () => {
    scene.remove(dome,night,diffuse,sun,sun.target)
    shadow.dispose()
    for (const obj of [dome,night]) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  }
  return setTime

}

function spawnPoint({spawn,origin}) {
  // Essentials kept the sub-block position that level.dat rounded down.
  return [spawn[0]-origin[0]+.53,spawn[1]-origin[1],spawn[2]-origin[2]+.43]
}

export function buildWorld(T,scene,data) {
  const setTime = lighting(T,scene)
  const ground = addTile(T,scene,materials(T,setTime.uniforms),data,meshTile(T,data,0))
  const start = spawnPoint(data)
  return {start,ground,setTime,floor:(x,z,y)=>ground(x,z,y,true)}
}

async function terrainFile(file) {
  const response = await fetch('/img/museum/terrain/' + file)
  if (!response.ok) throw new Error('Could not read terrain ' + file)
  return response.json()
}

async function prepareTile(T,file,pad) {
  const data = await terrainFile(file)
  const result = meshTile(T,data,pad)
  return {...result, size:data.size, palette:data.palette, origin:data.origin}
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async ({data:{file,pad}}) => {
    try {
      const T = await import('./vendor/three/three.module.min.js')
      const result = await prepareTile(T,file,pad)
      const buffers = [result.ids.buffer]
      for (const batch of result.chunks) {
        for (const array of Object.values(batch)) if (array.buffer) buffers.push(array.buffer)
      }
      self.postMessage(result,buffers)
    } catch (error) {
      self.postMessage({error:error.message})
    }
  }
}

// A distant tile uses a stepped heightfield in place of underground and interior faces.
function horizonTile(T,tile,span,{size:[width,depth],step,heights,colors},material) {
  const vertices = [], tints = [], indices = []
  const color = new T.Color()
  function face(a,b,c,d) {
    const n = vertices.length/3
    vertices.push(...a,...b,...c,...d)
    indices.push(n,n+1,n+2,n,n+2,n+3)
    for (let j=0;j<4;j++) tints.push(255*color.r,255*color.g,255*color.b)
  }
  const height = (x,z) => x<0 || z<0 || x>=width || z>=depth ? -128 : heights[x+z*width]
  for (let z=tile.z;z<tile.z+span;z+=step) for (let x=tile.x;x<tile.x+span;x+=step) {
    const u=x/step,v=z/step,y=height(u,v)
    if (y===-128) continue
    const a=[x,y,z],b=[x,y,z+step],c=[x+step,y,z+step],d=[x+step,y,z]
    color.setHex(colors[u+v*width])
    face(a,b,c,d)
    for (const [p,q,h] of [[a,b,height(u-1,v)],[b,c,height(u,v+1)],[c,d,height(u+1,v)],[d,a,height(u,v-1)]]) {
      if (h>=y) continue
      const base = h===-128 ? Math.max(0,y-3) : h
      face(q,p,[p[0],base,p[2]],[q[0],base,q[2]])
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Uint8BufferAttribute(tints,3,true))
  geo.computeVertexNormals()
  return new T.Mesh(geo,material)
}

export async function buildTerrain(T,scene,manifest,onDraw = () => {}) {
  const {tileSize:span,padding:pad,origin} = manifest
  const start = spawnPoint(manifest)
  const phone = globalThis.matchMedia?.('(pointer: coarse)').matches
  const setTime = lighting(T,scene)
  const shared = materials(T,setTime.uniforms)
  const distant = new T.MeshLambertMaterial({vertexColors:true})
  const lod = await terrainFile('lod.json')
  const tiles = manifest.tiles.map(tile => {
    const low = horizonTile(T,tile,span,lod,distant)
    low.raycast = function (ray,hits) {
      if (this.visible) T.Mesh.prototype.raycast.call(this,ray,hits)
    }
    scene.add(low)
    return {...tile,low}
  })
  const index = new Map(tiles.map(tile=>[tile.x+','+tile.z,tile]))
  const workers = []
  let range = phone ? 49 : 78, x=start[0], z=start[2], disposed=false
  let lastCell='', ready=Promise.resolve()
  let shadowX=Infinity, shadowZ=Infinity
  const queue = []
  function unload(tile) {
    if (tile.group) {
      scene.remove(tile.group)
      for (const part of tile.group.children) part.geometry.dispose()
      tile.group = tile.ground = null
    }
  }
  async function run(lane) {
    if (lane.busy) return
    lane.busy=true
    while (queue.length && !disposed) {
      const tile = queue.shift()
      tile.busy=true
      try {
        const result = lane.worker ? await new Promise((resolve,reject) => {
          lane.worker.onmessage = ({data}) => data.error ? reject(new Error(data.error)) : resolve(data)
          lane.worker.onerror = event => reject(new Error(event.message))
          lane.worker.postMessage({file:tile.file,pad})
        }) : await prepareTile(T,tile.file,pad)
        if (tile.near && !disposed) {
          const group = new T.Group()
          group.position.set(...result.origin.map((v,i)=>v-origin[i]))
          tile.ground = addTile(T,group,shared,result,result)
          tile.group = group
          tile.low.visible = false
          scene.add(group)
          setTime.refreshShadow(x,z)
          onDraw()
        }
        tile.resolve()
      } catch(error) {
        lastCell=''
        tile.reject(error)
      } finally {
        tile.busy=false
        tile.promise=null
      }
    }
    lane.busy=false
  }
  for (let i=0;i<(phone?1:2);i++) {
    const worker = typeof Worker === 'undefined' ? null : new Worker(import.meta.url,{type:'module'})
    workers.push({worker})
  }
  function update(px,pz) {
    x=px
    z=pz
    const cell = Math.floor(x/8)+','+Math.floor(z/8)
    if (cell===lastCell || disposed) return ready
    lastCell=cell
    if (Math.hypot(x-shadowX,z-shadowZ)>40) {
      shadowX=x
      shadowZ=z
      setTime.refreshShadow(x,z)
    }
    for (const tile of queue) {
      tile.resolve()
      tile.promise=null
    }
    queue.length=0
    const loading=[]
    for (const tile of tiles) {
      const dx=Math.max(0,Math.abs(x-tile.x-span/2)-span/2)
      const dz=Math.max(0,Math.abs(z-tile.z-span/2)-span/2)
      tile.distance=Math.hypot(dx,dz)
      const detail = phone ? 26 : range<=64 ? 46 : 72
      tile.near=tile.distance<=detail
      if (!tile.near && tile.distance>detail+9) unload(tile)
      tile.low.visible=!tile.group && tile.distance<=range+12
      if (!tile.near || tile.group) continue
      if (!tile.busy) {
        tile.promise = new Promise((resolve,reject)=>{ tile.resolve=resolve; tile.reject=reject })
        queue.push(tile)
      }
      loading.push(tile.promise)
    }
    queue.sort((a,b)=>a.distance-b.distance)
    for (const lane of workers) run(lane)
    ready=Promise.all(loading)
    ready.catch(error=>console.warn('Terrain loading failed',error))
    return ready
  }
  function surface(x,z,y,below) {
    const tile=index.get(Math.floor(x/span)*span+','+Math.floor(z/span)*span)
    if (!tile?.group) return null
    const p=tile.group.position
    const top=tile.ground(x-p.x,z-p.z,y-p.y,below)
    return top == null ? null : top+p.y
  }
  function setRange(blocks) {
    range=Math.max(20,blocks)
    scene.fog.near=range*.44
    scene.fog.far=range
    lastCell=''
    return update(x,z)
  }
  function dispose() {
    disposed=true
    for (const lane of workers) lane.worker?.terminate()
    for (const tile of tiles) {
      tile.resolve?.()
      unload(tile)
      scene.remove(tile.low)
      tile.low.geometry.dispose()
    }
    setTime.dispose()
    shared[0].map.dispose()
    for (const mat of [...shared,distant]) mat.dispose()
  }
  const initial = setRange(range)
  return {start,update,setTime,setRange,dispose,ready:initial,initialTiles:tiles.filter(tile=>tile.promise).length,
    ground:(x,z,y)=>surface(x,z,y,false),floor:(x,z,y)=>surface(x,z,y,true)}
}
