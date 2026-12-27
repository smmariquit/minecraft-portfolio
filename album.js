async function loadArchive() {
  const response = await fetch('/img/hc-archive/photos.json')
  if (!response.ok) throw new Error('Photo index unavailable')
  const photos = await response.json()
  const archive = document.createElement('section')
  archive.className = 'archive'
  const nav = document.createElement('nav')
  nav.setAttribute('aria-label', 'Jump to year')
  archive.append(document.getElementById('photo-search').content.cloneNode(true),nav)
  const input = archive.querySelector('input')
  const count = archive.querySelector('output')
  const captions = new Map()
  let group
  for (const [file, id, date, source, alt, provenance] of photos) {
    const year = date.slice(0,4) || 'Archive'
    if (group?.id !== year) {
      const jump = document.createElement('a')
      jump.href = '#' + year
      jump.textContent = year
      nav.append(jump)
      group = document.createElement('div')
      group.id = year
      const title = document.createElement('h2')
      title.textContent = date ? year : 'In the gallery by November 30, 2025'
      group.append(title)
      archive.append(group)
    }
    const link = document.createElement('a')
    link.href = file
    link.dataset.id = id
    link.dataset.source = source
    link.dataset.date = provenance || date
    const image = new Image()
    image.loading = 'lazy'
    image.alt = alt
    image.src = '/img/hc-archive/' + id + '-sm.webp'
    link.append(image)
    group.append(link)
    const month = date.length >= 7 ? new Date(date.slice(0,7)+'-01T00:00Z').toLocaleString('en',{month:'long',timeZone:'UTC'}) : ''
    const event = date === '2025-04-23' || date === '2025-04-18' ? 'farewell goodbye spawn' : ''
    captions.set(link,[alt,month,date,provenance,event].join(' ').toLowerCase())
  }
  function filter() {
    const terms = input.value.toLowerCase().trim().split(/\s+/)
    let total = 0
    for (const [link, caption] of captions) {
      link.hidden = !terms.every(term => caption.includes(term))
      if (!link.hidden) total++
    }
    for (const jump of nav.children) {
      const section = document.getElementById(jump.hash.slice(1))
      jump.hidden = section.hidden = !section.querySelector('a:not([hidden])')
    }
    nav.hidden = !total
    count.textContent = total === 1 ? '1 photo' : total + ' photos'
    archive.querySelector('.no-results').hidden = total > 0
  }
  input.addEventListener('input', filter)
  archive.querySelector('.no-results button').onclick = () => {
    input.value = ''
    filter()
    input.focus()
  }
  document.querySelector('.opening').remove()
  document.querySelector('.album section').replaceWith(archive)
  document.querySelectorAll('.browse').forEach(link => {
    link.textContent = 'Photo story'
    link.href = '/hearthcraft'
  })
  filter()
  document.title = 'All ' + photos.length + ' photos | HearthCraft'
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
}

if (document.documentElement.classList.contains('browsing')) {
  try {
    await loadArchive()
  } catch (error) {
    document.documentElement.classList.remove('browsing')
    console.error(error)
    document.querySelector('.mast').insertAdjacentHTML('afterend', '<p role="alert">The archive couldn’t load. <a href="">Try again</a></p>')
  }
}
const walking = document.documentElement.classList.contains('walking')
try {
  await import('./hearthcraft-gallery.js?v=album3')
  if (walking) {
    const experience = document.getElementById('experience')
    experience.hidden = false
    await import('./museum.js?v=load4')
    experience.inert = false
    document.getElementById('spawn-loader').remove()
  }
} catch (error) {
  if (!walking) throw error
  document.getElementById('load-status').textContent = 'Spawn couldn’t load. Please refresh.'
  document.querySelector('.xp').hidden = true
  console.error(error)
}

async function loadHistory() {
  const response = await fetch('/img/museum/signs.json')
  if (!response.ok) return
  const signs = (await response.json()).filter(sign => sign.pos[0] === -109 && /20[12]\d$/.test(sign.front[0])).reverse()
  if (!signs.length) return
  const wall = document.querySelector('.history')
  const plank = wall.querySelector('.plank')
  const [back,next] = wall.querySelectorAll('button')
  let index = Math.max(0, signs.findIndex(sign => sign.front[0] === 'Sept. 2019'))
  function show(step) {
    index = (index + step + signs.length) % signs.length
    const sign = signs[index]
    plank.classList.toggle('oak',sign.block === 'oak_wall_sign')
    plank.textContent = sign.front.join('\n')
  }
  back.onclick = () => show(-1)
  next.onclick = () => show(1)
  show(0)
  wall.hidden = false
}

if (document.querySelector('.opening') && !document.documentElement.classList.contains('walking')) {
  loadHistory().catch(console.warn)
}

const viewer = document.querySelector('.hc-viewer')
let start
viewer.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null
}, {passive:true})
viewer.addEventListener('touchend', event => {
  if (!start || event.touches.length || event.changedTouches.length !== 1) return
  const dx = event.changedTouches[0].clientX - start.clientX
  const dy = event.changedTouches[0].clientY - start.clientY
  if (Math.abs(dx) > Math.max(55,Math.abs(dy)*1.5)) {
    viewer.querySelector(dx < 0 ? '[aria-label="Next"]' : '[aria-label="Previous"]').click()
  }
  start = null
})
