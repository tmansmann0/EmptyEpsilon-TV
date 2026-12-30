const menu = document.querySelector('.menu')
const mast = menu.closest('header')

function expand(open) {
  menu.setAttribute('aria-expanded', String(open))
}

menu.hidden = false
menu.addEventListener('click', () => expand(menu.getAttribute('aria-expanded') === 'false'))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    expand(false)
    menu.focus()
  }
})
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) expand(false)
})
document.addEventListener('focusin', event => {
  if (!mast.contains(event.target)) expand(false)
})

// Highlight the OS only. Browsers often report the same CPU on both Mac architectures.
const platform = navigator.userAgentData?.platform || navigator.platform
if (/Android/.test(navigator.userAgent)) document.querySelector('#android').classList.add('current')
else if (!/CrOS|Mobile|iPad/.test(navigator.userAgent)) {
  if (/^Mac/i.test(platform) && navigator.maxTouchPoints < 2) document.querySelector('#macos').classList.add('current')
  if (/^Win/.test(platform)) document.querySelector('#windows').classList.add('current')
  if (/^Linux/.test(platform)) document.querySelector('#linux').classList.add('current')
}

// A station link still opens the original screen without dialog support.
const stations = [...document.querySelectorAll('.crew a')]
const viewer = document.querySelector('#station')
let selected = 0

function show(index) {
  selected = (index + stations.length) % stations.length
  const station = stations[selected]
  const name = station.querySelector('b').textContent
  const image = viewer.querySelector('img')
  image.src = station.href
  image.alt = name + ' station controls in landscape orientation'
  viewer.style.setProperty('--color', station.style.getPropertyValue('--color'))
  viewer.querySelector('#station-name').textContent = name
  viewer.querySelector('#duty').textContent = station.dataset.duty
}

if (viewer.showModal) {
  stations.forEach((station, index) => {
    station.setAttribute('aria-haspopup', 'dialog')
    station.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      show(index)
      viewer.showModal()
    })
  })
  viewer.querySelector('#next').addEventListener('click', () => show(selected + 1))
  viewer.querySelector('#previous').addEventListener('click', () => show(selected - 1))
  viewer.querySelector('#close').addEventListener('click', () => viewer.close())
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close()
  })
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') show(selected + 1)
    if (event.key === 'ArrowLeft') show(selected - 1)
  })
}
