const base = '/img/museum/entities/'
const deg = Math.PI/180

export async function addEntities(T,scene,manifest,draw) {
  const res = await fetch(base+'index.json')
  if (!res.ok) throw new Error('Could not load archived exhibits')
  const {entities,tiles} = await res.json()
  const manager = new T.LoadingManager(draw)
  const loader = new T.TextureLoader(manager)
  const atlas = new Map()
  const models = new Map()
  const skins = new Map()
  const groups = []
  const cube = new T.BoxGeometry()
  const anchor = new T.Object3D()
  const part = new T.Object3D()
  const dye = (name, fallback) => {
    if (typeof name==='number') return name
    if (/diamond/.test(name)) return 0x52d9db
    if (/iron|shears|minecart/.test(name)) return 0xc6c6c2
    if (/gold|totem/.test(name)) return 0xf5bd37
    if (/netherite/.test(name)) return 0x493e4b
    if (/leather/.test(name)) return 0x96623b
    if (/map|paper|egg|bone/.test(name)) return 0xf3e4bd
    if (/emerald/.test(name)) return 0x26c269
    if (/rose|tulip|potion/.test(name)) return 0xc75374
    return fallback
  }
  let batch
  function box(x,y,z,w,h,d,color,rotation=[],parent=anchor.matrix) {
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.rotation.set(...[0,1,2].map(i => (rotation[i]||0)*deg))
    part.updateMatrix()
    batch.push([part.matrix.clone().premultiply(parent),color])
  }
  function skull(index,tf) {
    if (!skins.has(batch)) skins.set(batch,[])
    skins.get(batch).push({index,tf})
  }
  function object(name,tf) {
    const c = dye(name,0xae8153)
    const emit = (x,y,w,h,d,color=c) => box(x,y,0,w,h,d,color,[],tf)
    if (/sword|axe|shovel|hoe|stick|arrow|trident|rod/.test(name)) {
      emit(0,-.03,.045,.5,.045,0x865331)
      if (name.includes('sword')) {
        emit(0,.1,.09,.36,.05)
        emit(0,-.08,.25,.06,.06)
      } else if (name.includes('axe')) emit(.035,.15,.26,.14,.065)
      else emit(0,.2,.12,.13,.06)
    } else if (/bottle|potion/.test(name)) {
      emit(0,-.06,.27,.28,.14)
      emit(0,.12,.11,.16,.11,0xb9ddff)
      emit(0,.21,.14,.04,.14,0x955c34)
    } else if (/flower|tulip|rose|allium|blossom/.test(name)) {
      emit(0,-.07,.03,.33,.03,0x56843e)
      emit(0,.12,.17,.16,.15,c)
    } else if (/block|head|skull|slate|bedrock|cake/.test(name)) emit(0,0,.36,.36,.32)
    else emit(0,0,.32,.39,.06)
  }
  function frame(e) {
    const tile = tiles[e.map]
    if (tile) {
      const [file,col,row,w,h] = tile
      if (!atlas.has(file)) atlas.set(file,{xyz:[],uv:[]})
      const {xyz,uv} = atlas.get(file)
      anchor.rotateZ(-e.turn*Math.PI/2)
      anchor.updateMatrix()
      for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        const p = new T.Vector3(u-.5,v-.5,.01).applyMatrix4(anchor.matrix)
        xyz.push(p.x,p.y,p.z)
        uv.push((col+u)/w,1-(row+1-v)/h)
      }
      return
    }
    if (!e.invisible) {
      box(0,0,0,.76,.76,.062,e.kind==='glow_item_frame'?0xf9ca50:0xc08c46)
      box(0,0,.032,.65,.65,.01,0x633b28)
    }
    if (e.item && !e.map) {
      anchor.translateZ(.13)
      anchor.rotateZ(-e.turn*Math.PI/4)
      anchor.updateMatrix()
      object(e.item,anchor.matrix)
    }
  }
  function stand(e) {
    const wood = 0xb48c57
    const [boots,pants,shirt,hat] = e.armor
    const bone = (x,y,key) => {
      const pivot = new T.Object3D()
      const [a,b,c] = e.pose[key] || [0,0,0]
      pivot.position.set(x,y,0)
      pivot.rotation.set(a*deg,-b*deg,-c*deg,'ZYX')
      pivot.updateMatrix()
      return pivot.matrix.premultiply(anchor.matrix)
    }
    if (e.base && !e.invisible) box(0,.04,0,.74,.08,.74,0x9e9d93)
    if (hat!=='' || !e.invisible) {
      const head = bone(0,1.49,'Head')
      if (hat==='player_head' && e.head!=null) {
        skull(e.head, head.multiply(new T.Matrix4().makeTranslation(0,.26,0)))
      } else if (hat!=='') {
        box(0,.26,0,.51,.51,.51,dye(hat,0xd2a47e),[],head)
        if (hat==='player_head') {
          box(0,.47,0,.53,.13,.53,0x52382b,[],head)
          for (const s of [-1,1]) box(.115*s,.26,.26,.065,.05,.02,0x3c2d2a,[],head)
        }
      } else box(0,.22,0,.13,.44,.13,wood,[],head)
    }
    const torso = bone(0,1.47,'Body')
    if (shirt!=='') box(0,-.33,0,.57,.73,.34,dye(shirt,wood),[],torso)
    else if (!e.invisible) {
      box(0,-.02,0,.75,.12,.19,wood,[],torso)
      for (const x of [-.15,.15]) box(x,-.38,0,.12,.65,.12,wood,[],torso)
    }
    for (const s of [-1,1]) {
      const side = s<0 ? 'Right' : 'Left'
      const leg = bone(.13*s,.79,side+'Leg')
      const arm = bone(.38*s,1.4,side+'Arm')
      if (pants!=='' || !e.invisible) {
        const width = pants!=='' ? .255 : .12
        box(0,-.36,0,width,.72,width,dye(pants,wood),[],leg)
      }
      if (boots!=='') box(0,-.61,.025,.28,.32,.34,dye(boots,wood),[],leg)
      if (shirt!=='') box(0,-.15,0,.22,.42,.32,dye(shirt,wood),[],arm)
      if (e.arms && !e.invisible) box(0,-.36,0,.13,.72,.13,wood,[],arm)
      const held = e.hands[s<0?0:1]
      if (held) object(held,arm.multiply(new T.Matrix4().makeTranslation(0,-.71,.16)))
    }
  }
  function animal(kind) {
    const bird = kind==='chicken', cat = kind==='cat', donkey = kind==='donkey'
    const color = bird?0xf6efde:cat?0xc17b38:donkey?0x897768:0xf09e9c
    const [w,h,d,legs] = bird?[.34,.35,.42,.22]:cat?[.32,.31,.68,.26]:donkey?[.66,.7,1.28,.68]:[.72,.62,.93,.32]
    box(0,legs+h/2,0,w,h,d,color)
    const y = legs+h, z = d/2
    box(0,y,z,w*.8,w*.8,w*.8,color)
    for (const s of [-1,1]) {
      box(s*w*.22,y+.04,z+w*.41,.045,.045,.02,0x191717)
      if (!bird) box(s*w*.27,y+w*.43,z,.07,donkey ? .32 : .11,.06,color)
      for (const end of bird?[0]:[-1,1]) box(s*w*.31,legs/2,end*d*.35,w*.21,legs,w*.21,bird?0xe5a636:color)
    }
    if (bird || !cat) box(0,y-.07,z+w*.46,w*.48,.1,.12,bird?0xe9a437:donkey?0xb8a082:0xdf8287)
    if (cat) box(0,y,-z,.065,.49,.065,color,[-25])
  }
  for (const e of entities) {
    const [x,y,z] = e.pos.map((n,i)=>n-manifest.origin[i])
    const tile = Math.floor(x/32)+','+Math.floor(z/32)
    if (!models.has(tile)) models.set(tile,[])
    batch = models.get(tile)
    anchor.position.set(x,y,z)
    anchor.scale.setScalar(e.small ? .5 : 1)
    if (e.face!==undefined) anchor.rotation.set(([90,-90][e.face]||0)*deg,[0,0,180,0,-90,90][e.face]*deg,0)
    else anchor.rotation.set(0,-e.yaw*deg,0)
    anchor.updateMatrix()
    if (e.kind.endsWith('frame')) frame(e)
    else if (e.kind==='armor_stand') stand(e)
    else if (e.kind==='painting') {
      const [w,h]=e.size
      box(0,0,0,w,h,.06,0x633c25)
      box(0,.18*h,.032,w-.12,h*.64-.12,.02,0x78a6c2)
      box(0,-.32*h,.032,w-.12,h*.36-.12,.02,0x315d47)
      box(.21*w,.23*h,.05,.19,.19,.02,0xffcd63)
    } else if (e.kind==='minecart') {
      box(0,.1,0,.96,.2,.78,0x514f53)
      for (const s of [-1,1]) {
        box(0,.36,s*.38,.96,.4,.06,0xaaa8a8)
        box(s*.45,.36,0,.06,.4,.75,0xaaa8a8)
      }
    } else if (e.kind==='item') object(e.item,anchor.matrix)
    else if (e.kind!=='area_effect_cloud') animal(e.kind)
  }
  const murals = []
  for (const [file,{xyz,uv}] of atlas) {
    const url = base+file
    const map = loader.load(url)
    map.colorSpace = T.SRGBColorSpace
    map.magFilter = T.NearestFilter
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const mesh = new T.Mesh(geometry,new T.MeshBasicMaterial({map,alphaTest:.35}))
    mesh.userData.mapURL = url
    scene.add(mesh)
    murals.push(mesh)
  }
  if (skins.size) {
    loader.load(base+'heads.png',map=>{
      const {width,height} = map.image
      map.colorSpace = T.SRGBColorSpace
      map.minFilter = map.magFilter = T.NearestFilter
      map.generateMipmaps = false
      const material = new T.MeshLambertMaterial({map,alphaTest:.35})
      // Java skin regions in BoxGeometry face order (+X, -X, +Y, -Y, +Z, -Z).
      const offsets = [[16,8],[0,8],[8,0],[16,0],[8,8],[24,8]]
      const {position,uv} = cube.attributes
      const v = new T.Vector3()
      for (const parts of skins.values()) {
        const xyz = [], coords = [], ids = []
        for (const {index,tf} of parts) {
          const x = index%16 * 64, y = Math.floor(index/16)*16
          if (x+64>width || y+16>height) throw new Error('Invalid archived head index')
          for (const overlay of [0,1]) {
            const start = xyz.length/3
            for (let i=0; i<position.count; i++) {
              v.fromBufferAttribute(position,i).multiplyScalar(.51*(overlay ? 1.125 : 1)).applyMatrix4(tf)
              xyz.push(v.x,v.y,v.z)
              const face = Math.floor(i/4)
              const [u0,v0] = offsets[face]
              const t = face===3 ? uv.getY(i) : 1-uv.getY(i)
              coords.push((x+overlay*32+u0+8*uv.getX(i))/width,1-(y+v0+8*t)/height)
            }
            for (const vertex of cube.index.array) ids.push(start+vertex)
          }
        }
        const geo = new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
        geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
        geo.setIndex(ids)
        geo.computeVertexNormals()
        geo.computeBoundingSphere()
        const mesh = new T.Mesh(geo,material)
        mesh.userData.headCount = parts.length
        mesh.boundingSphere = geo.boundingSphere
        groups.push(mesh)
        scene.add(mesh)
      }
    })
  }
  const paint = new T.MeshLambertMaterial()
  for (const parts of models.values()) {
    if (!parts.length) continue
    const mesh = new T.InstancedMesh(cube,paint,parts.length)
    parts.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,new T.Color(color))
    })
    mesh.computeBoundingSphere()
    groups.push(mesh)
    scene.add(mesh)
  }
  draw()
  return {
    update(x,z) {
      for (const mesh of groups) {
        const {center,radius} = mesh.boundingSphere
        mesh.visible = Math.hypot(x-center.x,z-center.z) < 96+radius
      }
    },
    pick(raycaster) {
      return raycaster.intersectObjects(murals,false)[0]?.object.userData.mapURL ?? null
    }
  }
}
