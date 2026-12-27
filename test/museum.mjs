import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { labels } from '../museum-labels.js'

const page = readFileSync(new URL('../hearthcraft.html',import.meta.url),'utf8')
const photos = [...page.matchAll(/href="([^"]+)" data-source="([^"]+)" data-date="([^"]+)"/g)]
assert.equal(labels.length, 6 * 4)
assert.equal(photos.length, labels.length)
assert.equal(new Set(photos.map(m => m[1])).size, photos.length)
for (const [i, [,file,source,date]] of photos.entries()) {
  assert.ok(existsSync(new URL('..'+file,import.meta.url)), file)
  assert.match(source,/^(https:\/\/hearthcraft\.net\/gallery\/[^/]+|\d+\/\d+)$/)
  assert.ok(Number.isFinite(Date.parse(date)))
  assert.ok(labels[i][0] && labels[i][1])
}

const archive = JSON.parse(readFileSync(new URL('../img/hc-archive/photos.json',import.meta.url)))
assert.equal(archive.length,366)
assert.equal(new Set(archive.map(row => row[1])).size,archive.length)
assert.deepEqual(archive.map(row=>row[2]),archive.map(row=>row[2]).sort().reverse())
assert.match(page,/href="\/hearthcraft\?view=spawn#history"/)
const wall = JSON.parse(readFileSync(new URL('../img/museum/signs.json',import.meta.url)))
  .filter(sign => sign.pos[0] === -109 && /20[12]\d$/.test(sign.front[0]))
assert.equal(wall.length,22)
assert.ok(wall.some(sign=>sign.front[0]==='Sept. 2019' && sign.front.includes('Without alts.')))
assert.equal(new Set(archive.map(row => row[0])).size,archive.length)
assert.equal(archive.filter(row => /^\d+$/.test(row[1])).length,300)
assert.equal(archive.filter(row => !row[2]).length,33)
for (const [file,id,date,source,alt,provenance] of archive) {
  if (!date) assert.match(provenance,/In the gallery by November 30, 2025/)
  if (date.length < 10) assert.ok(provenance)
  assert.ok(existsSync(new URL('..'+file,import.meta.url)),file)
  assert.ok(existsSync(new URL('../img/hc-archive/'+id+'-sm.webp',import.meta.url)),id)
  assert.ok(!date || Number.isFinite(Date.parse(date)))
  assert.match(source,/^(https:\/\/hearthcraft\.net\/gallery\/[^/]+|\d+\/\d+)$/)
  assert.ok(alt.trim())
}

const data = JSON.parse(readFileSync(new URL('../img/museum/spawn.json', import.meta.url)))
const [width,depth,height] = data.size
assert.equal(data.runs.filter((_,i)=>i%2).reduce((a,b)=>a+b,0),width*depth*height)
assert.ok(data.palette.every(block=>!/_sign$|_head$|_skull$/.test(block.name)))
const T = await import('../vendor/three/three.module.min.js')
const { buildWorld } = await import('../spawn-world.js')
const scene = new T.Scene()
const { start,ground,setTime } = buildWorld(T,scene,data)
const [x,y,z] = start
assert.equal(ground(x,z,y),data.spawn[1]-data.origin[1])
assert.equal(ground(-1,z,y),null)
assert.ok(scene.children.some(item=>item.isMesh))

const sun = scene.children.find(item=>item.isDirectionalLight)
setTime(.5,true)
assert.ok(sun.castShadow)
assert.ok(setTime.uniforms.shadersOn.value)
setTime(0)
assert.ok(!sun.castShadow)
assert.ok(setTime.uniforms.shadersOn.value)
setTime(.5,false)
assert.ok(!sun.castShadow)
assert.ok(!setTime.uniforms.shadersOn.value)
setTime.dispose()

const folder = new URL('../img/museum/',import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('terrain/index.json',folder)))
const locations = new Set()
for (const {x,z,file} of manifest.tiles) {
  const tile = JSON.parse(readFileSync(new URL('terrain/'+file,folder)))
  assert.equal(tile.origin[0]+manifest.padding,manifest.origin[0]+x)
  assert.equal(tile.origin[2]+manifest.padding,manifest.origin[2]+z)
  assert.equal(tile.runs.filter((_,i)=>i%2).reduce((a,b)=>a+b,0),tile.size.reduce((a,b)=>a*b,1))
  locations.add(x+','+z)
}
assert.equal(locations.size,manifest.tiles.length)
const {tiles,entities} = JSON.parse(readFileSync(new URL('entities/index.json',folder)))
assert.equal(entities.length,740)
const maps=entities.filter(item=>item.map!=null)
assert.equal(maps.length,280)
assert.equal(maps.filter(item=>!tiles[item.map]).length,22)
for (const [file] of Object.values(tiles)) assert.ok(existsSync(new URL('entities/'+file,folder)))

const helmets = entities.filter(e=>e.kind==='armor_stand' && e.armor[3]==='player_head')
assert.equal(helmets.length,226)
assert.equal(entities.filter(e=>'head' in e).length,helmets.length)
const atlas = readFileSync(new URL('entities/heads.png',folder))
assert.equal(atlas.readUInt32BE(16),1024)
const slots = atlas.readUInt32BE(20)
assert.ok(helmets.every(e=>Number.isInteger(e.head) && e.head>=0 && e.head<slots))
