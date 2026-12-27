import { labels } from './museum-labels.js'
import { buildTerrain } from './spawn-world.js?v=load4'

const get = id => document.getElementById(id)
const photos = [...document.querySelectorAll('.hc-photos a[data-source]')]
const keys = new Set()
const hall = get('hall')
const clamp = (v,min,max) => Math.max(min,Math.min(max,v))
const stick = get('stick')
let sx = 0, sz = 0, drag, frame, last, yaw = 0, pitch = -.01, flying = false
let T, scene, renderer, camera, world
const eye = 1.62
const mobile = matchMedia('(pointer:coarse)').matches
const range = get('range')
const shaders = get('shaders')
range.value = mobile ? '160' : '288'
shaders.checked = !mobile
try {
  const saved = JSON.parse(localStorage.getItem('hc-video'))
  if ([...range.options].some(option=>option.value===saved?.range)) range.value=saved.range
  if (typeof saved?.shaders==='boolean') shaders.checked=saved.shaders
} catch {}
let running=false, lastForward=-1000
let signs, entities, overview = false, vy = 0, jumpTime = -1000, travel = 0, hintTimer, lastMarker, phase=0
const angles = ['N','NE','E','SE','S','SW','W','NW']
const sunlight = [[.5,'Noon'],[.73,'Sunset'],[0,'Night'],[.27,'Dawn']]
const bar = [...document.querySelectorAll('#experience nav button')]
const historyView = [-105,-4.5,75.54,-Math.PI/2,0]
const leaderboardView = [-3.5,-178.5,121.5,0,0]
const notice = (text,duration=3200) => {
  clearTimeout(hintTimer)
  get('hint').textContent=text
  get('hint').hidden=false
  if (duration) hintTimer=setTimeout(()=>get('hint').hidden=true,duration)
}


photos.forEach((link,i) => {
  link.dataset.story = labels[i][1]
  const btn = document.createElement('button')
  btn.setAttribute('aria-label',labels[i][0])
  const thumb = link.querySelector('img').cloneNode()
  const year = document.createElement('span')
  year.textContent = link.dataset.date.slice(0,4)
  btn.append(thumb,year)
  btn.onclick = () => { get('plan').close(); link.click() }
  get('rooms').append(btn)
})
function stop() {
  running=false
  keys.clear()
  drag = null
  sx = sz = 0
  stick.firstElementChild.style.transform = ''
}
window.onblur = stop
function open(id) {
  stop()
  document.exitPointerLock?.()
  get(id).showModal()
}
get('map').onclick = () => open('plan')
get('book').onclick = () => open('guest')
get('help').onclick = () => open('guide')

// World coordinates from the archived DecentHolograms configuration.
const exhibits = [
  [-.53,75.5,-85.45,'The hot tub','See how players got started','“Jump in the hot tub to start playing!” The sign also offered /rtp or /wild. New players started with $1,000. In this museum, /rtp takes you to a random player photo.',0],
  [-23.68,74.66,-89.52,'Hearth Town','','This was the teleport to Hearth Town. In October 2023, the town got a Nether portal. By the following April, players could share supplies in community barrels.',13],
  [-17.53,77,-65.65,'Vote crate','','Players used /vote to support HearthCraft and earn rewards. The Collector’s Crate and Kindle Crate joined the vote shop in July 2021.',6],
  [-.45,79.04,-112.62,'Leaderboards','','A pressure plate here lifted players to the leaderboards on top of the mountain.',16],
  [-105.63,75,-4.53,'HearthCraft history','','The server started on Minecraft 1.12 in October 2018. The main world stayed in place from July 2019 through April 2025.',1],
  [-69.35,64.87,-64.51,'Mailroom','','Players could drop items into hoppers here to send them to staff. The sign asked them to go easy on the heads from HeadDatabase.',5],
  [-.54,78.74,-61.39,'Welcome to HearthCraft','','The welcome sign promised that the main world would never reset. Players could gather supplies in a separate resource world and sell them through /shop.',3],
]
const markers = []
function placeMarkers(origin) {
  for (const [x,y,z,title,subtitle,story,index] of exhibits) {
    const btn = document.createElement('button')
    btn.textContent = title
    if (subtitle) {
      const sub = document.createElement('small')
      sub.textContent = subtitle
      btn.append(sub)
    }
    btn.onclick = () => {
      const dialog = get('artifact')
      dialog.querySelector('h2').textContent = title
      dialog.querySelector('p').textContent = story
      get('related').textContent = index === 0 ? '/rtp' : labels[index][0]
      get('related').onclick = () => { dialog.close(); photos[index || Math.floor(Math.random()*photos.length)].click() }
      open('artifact')
    }
    get('markers').append(btn)
    markers.push({btn,point:new T.Vector3(x-origin[0],y-origin[1],z-origin[2])})
  }
}
function draw() {
  if (!world) return
  const p=camera.position
  camera.rotation.set(pitch,-yaw,0,'YXZ')
  entities?.update(p.x,p.z)
  renderer.render(scene,camera)
  const [x,y,z]=world.origin
  const coords=[Math.floor(x+p.x),Math.floor(y+p.y-eye),Math.floor(z+p.z)]
  const label=overview ? "Spawn island" : angles[(Math.round(yaw*4/Math.PI)%8+8)%8]+'  '+coords.join('  ')+(flying?'  ↑':'')
  if (get('coords').textContent!==label) get('coords').textContent=label
  lastMarker=null
  const occupied=[]
  for (const {btn,point} of markers) {
    const q=point.clone().project(camera)
    const left=(1+q.x)*innerWidth/2, top=(1-q.y)*innerHeight/2
    btn.hidden=overview || q.z>1 || q.z<0 || left<78 || left>innerWidth-78 || top<90 || top>innerHeight-80 ||
      point.distanceTo(p)<1.5 || point.distanceTo(p)>16 || occupied.some(([u,v])=>Math.abs(left-u)<165 && Math.abs(top-v)<60)
    if (btn.hidden) continue
    occupied.push([left,top])
    btn.style.left=left+'px'
    btn.style.top=top+'px'
    if (Math.abs(left-innerWidth/2)<77 && Math.abs(top-innerHeight/2)<34) lastMarker=btn
  }
}
function resize() {
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.8?84:70
  camera.updateProjectionMatrix()
  if (overview) aerialPosition()
  draw()
}
function flight(value) {
  flying=value
  vy=0
  get('fly').setAttribute('aria-pressed',value)
}
function loadAround() {
  return world.update(camera.position.x,camera.position.z)
}
function resetView() {
  travel++
  stop()
  document.exitPointerLock?.()
  document.body.classList.remove('clean')
  if (overview) world.setRange(+range.value)
  clearTimeout(hintTimer)
  get('hint').hidden=true
  overview=false
  get('overview').setAttribute('aria-pressed',false)
  flight(false)
}
function home() {
  resetView()
  yaw=0
  pitch=-.01
  camera.position.fromArray(world.start)
  camera.position.y+=eye
  loadAround()
  draw()
}
function aerialPosition() {
  const distance=Math.max(world.depth,world.width/camera.aspect)*.55/Math.tan(camera.fov*Math.PI/360)
  camera.position.set(world.width/2,world.height+distance,world.depth/2)
  yaw=0
  pitch=-Math.PI/2
}
let previous
async function aerial() {
  if (overview) {
    resetView()
    camera.position.copy(previous.pos)
    yaw=previous.yaw
    pitch=previous.pitch
    flight(previous.flying)
    loadAround()
    draw()
    return
  }
  document.exitPointerLock?.()
  previous={pos:camera.position.clone(),yaw,pitch,flying}
  stop()
  overview=true
  get('overview').setAttribute('aria-pressed',true)
  const ticket=++travel
  notice('Loading the island…',0)
  aerialPosition()
  draw()
  await world.setRange(1e5)
  if (ticket!==travel) return
  draw()
  notice(mobile?'Tap the island to fly there. Tap the mountains to return.':'Select a spot to fly there. Press 3 to return.')
}
async function warp(x,z,y,heading=0,tilt=-.64) {
  if (get('travel').open) get('travel').close()
  resetView()
  const ticket=travel
  flight(true)
  yaw=heading
  pitch=tilt
  camera.position.set(x-world.origin[0],y==null?world.height+12:y-world.origin[1],z-world.origin[2])
  notice('Loading terrain…',0)
  await loadAround()
  if (travel!==ticket) return
  const p=camera.position
  const ground=world.floor(p.x,p.z,world.height+2)
  if (ground==null && y==null) {
    home()
    notice('That spot is outside the saved build.')
    return
  }
  p.y=y==null?ground+10:y-world.origin[1]
  draw()
  notice(mobile?'Flight is on. Hold ▼ to descend.':'Flight is on. Hold Shift to descend.')
}
function atlas() {
  const marker=get('chart').querySelector('i')
  marker.style.left=100*camera.position.x/world.width+'%'
  marker.style.top=100*camera.position.z/world.depth+'%'
  open('travel')
}
function waypoint(name,left,top,x,z,...view) {
  const line=document.createElementNS('http://www.w3.org/2000/svg','line')
  line.setAttribute('x1',x-world.origin[0])
  line.setAttribute('y1',z-world.origin[2])
  line.setAttribute('x2',left+'%')
  line.setAttribute('y2',top+'%')
  get('chart').querySelector('svg').append(line)
  const btn=document.createElement('button')
  btn.textContent=name
  btn.style.left=left+'%'
  btn.style.top=top+'%'
  btn.onclick=()=>{
    if (name==='Spawn') { get('travel').close(); home() }
    else warp(x,z,...view)
  }
  get('warps').append(btn)
}
function showMap(url) {
  get('original').href=get('painting').src=url
  open('art')
}
function select(x,y) {
  const ray=new T.Raycaster()
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
  if (overview) {
    const hit=ray.intersectObjects(scene.children).find(h=>h.point.y>=0 && h.point.y<=world.height+2)
    if (hit) warp(hit.point.x+world.origin[0],hit.point.z+world.origin[2])
    else notice('Select the island to fly there.')
    return true
  }
  if (lastMarker && document.pointerLockElement) { lastMarker.click();return true }
  ray.far=8
  const lines=signs?.pick(ray)
  if (lines) {
    get('sign').querySelector('p').textContent=lines.join('\n')
    open('sign')
    return true
  }
  ray.far=16
  const url=entities?.pick?.(ray)
  if (url) { showMap(url);return true }
  return false
}
function jump() {
  if (overview) return
  const now=performance.now()
  if (now-jumpTime<340) {
    flight(!flying)
    notice(flying?'Flight enabled':'Flight disabled')
    jumpTime=-1000
  } else {
    if (!flying && vy===0) vy=8.4
    jumpTime=now
  }
  start()
}
function step(dx,dz) {
  const p=camera.position
  const x=clamp(p.x+dx,.6,world.width-.6)
  const z=clamp(p.z+dz,.6,world.depth-.6)
  if (!flying) {
    const floor=world.ground(x,z,p.y-eye)
    if (floor!=null && floor>p.y-eye+.6) return
    if (floor==null && (vy===0 || world.floor(x,z,p.y-eye)==null)) return
    if (floor!=null && floor>p.y-eye) p.y=floor+eye
  }
  p.x=x
  p.z=z
}
function move(now) {
  const dt=clamp((now-last)/1000,0,.06)
  last=now
  frame=null
  if (overview || document.querySelector('dialog[open]')) return
  const p=camera.position
  const x=sx+Number(keys.has('d'))-Number(keys.has('a'))
  const z=sz+Number(keys.has('s'))-Number(keys.has('w'))
  const dy=Number(keys.has(' '))-Number(keys.has('shift'))
  const sprint=running || (!flying && keys.has('shift'))
  const speed=dt*(flying?11:4.32)*(sprint?(flying?2.5:1.35):1)/Math.max(1,Math.hypot(x,z))
  if (x || z) {
    step((x*Math.cos(yaw)-z*Math.sin(yaw))*speed,0)
    step(0,(x*Math.sin(yaw)+z*Math.cos(yaw))*speed)
    loadAround()
  }
  if (flying) p.y=clamp(p.y+dy*dt*10,eye+1,world.height+60)
  else {
    const floor=world.floor(p.x,p.z,p.y-eye+.001)
    if (floor!=null) {
      vy-=dt*28
      p.y+=vy*dt
      if (p.y<=floor+eye) {p.y=floor+eye;vy=0}
    } else { flight(true) }
  }
  yaw+=(Number(keys.has('arrowright'))-Number(keys.has('arrowleft')))*dt*2
  pitch=clamp(pitch+(Number(keys.has('arrowup'))-Number(keys.has('arrowdown')))*dt*1.6,-1.54,1.54)
  draw()
  if (keys.size || sx || sz || vy) frame=requestAnimationFrame(move)
}
function start() {
  if (!frame) { last=performance.now(); frame=requestAnimationFrame(move) }
}
function controls() {
  window.addEventListener('resize',resize)
  get('graphics').onclick=()=>open('video')
  get('video').onchange=()=>{
    try { localStorage.setItem('hc-video',JSON.stringify({range:range.value,shaders:shaders.checked})) } catch {}
    if (!overview) world.setRange(+range.value)
    world.setTime(sunlight[phase][0],shaders.checked)
    draw()
  }
  get('home').onclick=home
  get('atlas').onclick=atlas
  get('overview').onclick=aerial
  get('fly').onclick=()=>{
    if (overview) return
    flight(!flying)
    notice(flying?'Flight is on.':'Flight is off.')
    start()
  }
  get('sun').onclick=()=>{
    phase=(phase+1)%sunlight.length
    world.setTime(sunlight[phase][0])
    notice(sunlight[phase][1])
    draw()
  }
  get('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  get('full').hidden=!document.fullscreenEnabled
  get('island').src='/img/museum/terrain/atlas.png'
  get('island').onclick=e=>{
    const r=e.target.getBoundingClientRect()
    warp(world.origin[0]+(e.clientX-r.left)*world.width/r.width,world.origin[2]+(e.clientY-r.top)*world.depth/r.height)
  }
  get('whole').onclick=()=>{get('travel').close();if(!overview)aerial()}
  waypoint('Spawn',69,45,-1,-73)
  waypoint('Event grounds',20,77,-148,47)
  waypoint('Mountain',74,17,0,-164)
  waypoint('History wall',31,56,...historyView)
  waypoint('Leaderboards',41,9,...leaderboardView)
  waypoint('PvP arena',16,41,-179,-87)
  waypoint('Hearth-chan',41,27,-7,-98.5,75,-Math.PI/2,0)
  waypoint('Land claiming',52,92,1,53,104.5,Math.PI/2,0)
  waypoint('Basics',74,69,0,59,104.5,-Math.PI/2,0)
  waypoint('East wall',85,32,124,-122.5,72.5,Math.PI/2,0)
  for (const btn of bar) btn.addEventListener('click',()=>btn.blur())
  window.onkeydown=e=>{
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey) return
    const key=e.key.toLowerCase()
    if (!e.repeat && key==='f1') {
      e.preventDefault()
      document.body.classList.toggle('clean')
      return
    }
    if (!e.repeat && /^[1-8]$/.test(key)) {bar[Number(key)-1].click();return}
    if (overview || !['w','a','s','d',' ','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) return
    if (key===' ' && e.target.closest('button')) return
    e.preventDefault()
    if (key==='w' && !e.repeat) {
      running=performance.now()-lastForward<300
      lastForward=performance.now()
    }
    if (key===' ' && !e.repeat) jump()
    keys.add(key)
    start()
  }
  window.onkeyup=e=>{
    const key=e.key.toLowerCase()
    if (key==='w') running=false
    keys.delete(key)
  }
  hall.onpointerdown=e=>{
    if (document.pointerLockElement) {select(innerWidth/2,innerHeight/2);return}
    if (drag) return
    hall.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
  }
  hall.onpointermove=e=>{
    if (overview || drag?.id!==e.pointerId || document.pointerLockElement) return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if (Math.hypot(dx,dy)<4 && !drag.moved) return
    drag.moved=true
    yaw=drag.yaw-dx*3.2/innerWidth
    pitch=clamp(drag.pitch+dy*2/innerHeight,-1.54,1.54)
    draw()
  }
  hall.onpointerup=e=>{
    if (drag?.id!==e.pointerId || drag.moved || select(e.clientX,e.clientY)) return
    if (e.pointerType==='mouse' && hall.requestPointerLock) {
      hall.requestPointerLock()?.catch(()=>notice('Drag to look around.'))
    }
  }
  document.onpointerlockchange=()=>{
    stop()
    if(document.pointerLockElement) notice('Press Esc to release the mouse.')
  }
  document.onmousemove=e=>{
    if (!document.pointerLockElement || overview) return
    yaw+=e.movementX*.0025
    pitch=clamp(pitch-e.movementY*.0025,-1.54,1.54)
    draw()
  }
  hall.onlostpointercapture=()=>drag=null
  stick.hidden=get('flight').hidden=false
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
  stick.onpointermove=e=>{
    if (!stick.hasPointerCapture(e.pointerId)) return
    const rect=stick.getBoundingClientRect()
    const dx=e.clientX-rect.x-rect.width/2,dz=e.clientY-rect.y-rect.height/2
    const radius=Math.max(36,Math.hypot(dx,dz))
    sx=dx/radius
    sz=dz/radius
    stick.firstElementChild.style.transform='translate('+sx*32+'px,'+sz*32+'px)'
    start()
  }
  stick.onlostpointercapture=()=>{sx=sz=0;stick.firstElementChild.style.transform=''}
  for(const [id,key] of [['up',' '],['down','shift']]){
    const button=get(id)
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);if(key===' ')jump();keys.add(key);start()}
    button.onlostpointercapture=()=>keys.delete(key)
  }
}
try {
  const [three,data]=await Promise.all([import('./vendor/three/three.module.min.js'),fetch('/img/museum/terrain/index.json').then(r=>r.json())])
  T=three
  renderer=new T.WebGLRenderer({antialias:false})
  renderer.shadowMap.enabled=!mobile
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.5))
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(70,1,.06,4000)
  const [width,depth,height]=data.size
  const status = get('load-status')
  const progress = get('spawn-loader').style
  let loaded = 0
  status.textContent = 'Loading the island…'
  const terrain=await buildTerrain(T,scene,data,()=>{
    if (!world) return
    if (loaded < world.initialTiles) {
      loaded++
      progress.setProperty('--done', loaded / (world.initialTiles + 2))
      return
    }
    draw()
  })
  world=Object.assign(terrain,{width,depth,height,origin:data.origin})
  world.setTime(.5,shaders.checked)
  await world.ready
  await world.setRange(+range.value)
  placeMarkers(data.origin)
  hall.append(renderer.domElement)
  get('flat').hidden=true
  resize()
  home()
  controls()
  if (location.hash === "#map") atlas()
  status.textContent = 'Loading maps and player heads…'
  const {addEntities}=await import('./spawn-entities.js?v=heads')
  entities=await addEntities(T,scene,data,draw)
  progress.setProperty('--done', (loaded + 1) / (loaded + 2))
  status.textContent = 'Loading signs…'
  const {addSigns}=await import("./spawn-signs.js")
  signs=await addSigns(T,scene,data,draw)
  if (location.hash === '#leaderboards') await warp(...leaderboardView)
  if (location.hash === '#history') await warp(...historyView)
  draw()
  progress.setProperty('--done', 1)
  notice(mobile?'Use the stick to walk. Double tap ▲ to fly.':'Click to look around. Walk with WASD. Double tap Space to fly.',7000)
  await new Promise(requestAnimationFrame)
} catch(error) {
  console.warn('Museum loading error',error)
  if (renderer?.domElement.isConnected) notice('Some exhibits could not load.')
  else {
    for (const id of ['home','atlas','overview','fly','sun','walk','aim','graphics','full']) get(id).hidden=true
    get('flat').hidden=false
    notice('3D is unavailable. Open Photos to explore the archive.',0)
    hall.onclick=()=>open('plan')
  }
}
