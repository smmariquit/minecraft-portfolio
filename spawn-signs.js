const wood = {
  oak:0xc9985f, birch:0xe2ce98, spruce:0x946138, dark_oak:0x61402d,
  cherry:0xf3c8c3, jungle:0xbc8755, acacia:0xc76b40, bamboo:0xd4b552,
  mangrove:0x944939, crimson:0x944564, warped:0x37877a, pale_oak:0xebe5d8
}
const ink = {black:'#160f0b', cyan:'#42e3ec', light_blue:'#8edfff', magenta:'#fb79ff', lime:'#b9ff56', yellow:'#ffe459'}
const angles = {south:0, west:-Math.PI/2, north:Math.PI, east:Math.PI/2}

function lettering(ctx,x,y,w,sign,lines,timber) {
  const h=w/2
  ctx.fillStyle='#'+timber.toString(16).padStart(6,'0')
  ctx.fillRect(x,y,w,h)
  for (let i=0;i<56;i++) {
    ctx.fillStyle=i%2?'#fff1':'#25120414'
    ctx.fillRect(x+(i*83)%(w*.78),y+(i*7)%h,1+(i*19)%(w*.21),1)
  }
  ctx.strokeStyle='#351e13aa'
  ctx.lineWidth=2
  ctx.strokeRect(x+1,y+1,w-2,h-2)
  const shade = ink[sign.color] || ink.black
  ctx.fillStyle=shade
  ctx.strokeStyle=shade===ink.black?'#ffe4b4':'#211408'
  ctx.lineWidth=w/56
  ctx.lineJoin='round'
  ctx.font='bold '+Math.floor(w*.09)+'px monospace'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  lines.forEach((line,i)=>{
    const top=y+h*(.17+.22*i)
    if (sign.glowing || shade!==ink.black || timber<0xa00000) ctx.strokeText(line,x+w/2,top,w*.94)
    ctx.fillText(line,x+w/2,top,w*.94)
  })
}

export async function addSigns(T,scene,manifest,draw) {
  const response=await fetch('/img/museum/signs.json')
  if (!response.ok) throw new Error('Sign archive unavailable')
  const signs=await response.json()
  const boards=[], faces=[], meshes=[]
  const anchor=new T.Object3D()
  const part=new T.Object3D()
  const box=(y,width,height,depth,color)=>{
    part.position.set(0,y,0)
    part.scale.set(width,height,depth)
    part.updateMatrix()
    boards.push([part.matrix.clone().premultiply(anchor.matrix),color])
  }
  for (const sign of signs) {
    const {facing,rotation}=sign.properties
    const timber=wood[sign.block.replace(/(_wall)?_sign$/,'')] || wood.oak
    const [x,y,z]=sign.pos.map((n,i)=>n-manifest.origin[i])
    anchor.position.set(x+.5,y+(facing ? .54 : 1.08),z+.5)
    anchor.rotation.y=facing ? angles[facing] : -Number(rotation||0)*Math.PI/8
    if (facing) anchor.translateZ(-.4375)
    anchor.updateMatrix()
    box(0,1,.5,.085,timber)
    if (!facing) box(-.54,.085,1.08,.085,timber)
    for (const [side,lines] of [sign.front,sign.back].entries()) {
      if (!lines?.some(line=>line.trim())) continue
      if (side) anchor.rotateY(Math.PI)
      anchor.updateMatrix()
      faces.push({sign,lines,timber,tf:anchor.matrix.clone()})
    }
  }
  const boardsMesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),boards.length)
  boards.forEach(([matrix,color],i)=>{
    boardsMesh.setMatrixAt(i,matrix)
    boardsMesh.setColorAt(i,new T.Color(color))
  })
  scene.add(boardsMesh)
  const w=matchMedia('(pointer:coarse)').matches ? 128 : 192
  const h=w/2, columns=Math.floor(2048/w), capacity=columns*Math.floor(2048/h)
  for(let offset=0;offset<faces.length;offset+=capacity) {
    const page=faces.slice(offset,offset+capacity)
    const canvas=document.createElement('canvas')
    canvas.width=columns*w
    canvas.height=Math.ceil(page.length/columns)*h
    const ctx=canvas.getContext('2d',{alpha:false})
    const points=[],uv=[]
    page.forEach(({sign,lines,timber,tf},i)=>{
      const x=i%columns*w, y=Math.floor(i/columns)*h
      lettering(ctx,x,y,w,sign,lines,timber)
      for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        const p=new T.Vector3(u-.5,(v-.5)*.5,.044).applyMatrix4(tf)
        points.push(p.x,p.y,p.z)
        uv.push((x+1+u*(w-2))/canvas.width,1-(y+1+(1-v)*(h-2))/canvas.height)
      }
    })
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.magFilter=T.NearestFilter
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map}))
    mesh.userData.offset=offset
    meshes.push(mesh)
    scene.add(mesh)
  }
  draw()
  return {
    pick(raycaster) {
      const [hit]=raycaster.intersectObjects(meshes,false)
      if (!hit) return null
      return faces[hit.object.userData.offset+Math.floor(hit.faceIndex/2)].lines
    }
  }
}
