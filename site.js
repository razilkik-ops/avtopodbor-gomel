'use strict'

const header = document.querySelector('.header')
const menu = header.querySelector('.menu')
const nav = header.querySelector('nav')

function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 12)
}
window.addEventListener('scroll', updateHeader, { passive: true })
updateHeader()

function setMenu(open) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню')
  menu.querySelector('img').src = open ? 'icons/close.svg' : 'icons/menu.svg'
  if (open) nav.querySelector('a').focus({ preventScroll: true })
}
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')))
document.addEventListener('click', event => {
  if (header.classList.contains('open') && !menu.contains(event.target)) setMenu(false)
})
document.addEventListener('focusin', event => {
  if (header.classList.contains('open') && !header.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
matchMedia('(max-width: 1030px)').addEventListener('change', () => setMenu(false))

const hero = document.querySelector('.hero')
const slides = [...hero.querySelectorAll('.hero-photo')]
const content = hero.querySelectorAll('[data-slide]')
const segments = hero.querySelectorAll('.track i')
const play = hero.querySelector('.playback')
const mobile = matchMedia('(max-width: 760px)')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let paused = false
let visible = false
let active = 0
let target = 0
let timer

function scheduleSlide() {
  clearTimeout(timer)
  if ((paused && !mobile.matches) || !visible || document.hidden) return
  timer = setTimeout(() => {
    if (document.querySelector('dialog[open], .header.open')) {
      scheduleSlide()
    } else {
      move(1)
    }
  }, 3000)
}

function setPlayback(stopped) {
  paused = stopped
  play.setAttribute('aria-label', paused ? 'Включить смену услуг' : 'Приостановить смену услуг')
  play.querySelector('img').src = paused ? 'icons/play.svg' : 'icons/pause.svg'
  hero.querySelector('h1').setAttribute('aria-live', paused ? 'polite' : 'off')
  scheduleSlide()
}
play.addEventListener('click', () => setPlayback(!paused))
mobile.addEventListener('change', () => setPlayback(false))
document.addEventListener('visibilitychange', scheduleSlide)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting && entry.intersectionRatio >= .25
  scheduleSlide()
}, {threshold: 0.25}).observe(hero)
setPlayback(paused)

async function move(step) {
  clearTimeout(timer)
  target = (target + step + slides.length) % slides.length
  const next = target
  const image = slides[next]
  if (!image.hasAttribute('src')) {
    image.srcset = image.dataset.srcset
    image.src = image.dataset.src
  }
  try {
    await image.decode()
  } catch {
    // Keep service details usable even if an illustration fails to load.
    if (image.complete && !image.naturalWidth) image.removeAttribute('src')
  }
  if (next !== target) return
  if (next === active) return scheduleSlide()
  const previous = slides[active]
  previous.classList.remove('arriving')
  segments[active].classList.remove('active')
  active = next
  image.classList.add('arriving')
  image.hidden = !image.naturalWidth
  const hidePrevious = () => {
    if (previous !== slides[active]) previous.hidden = true
  }
  if (reducedMotion.matches || image.hidden) hidePrevious()
  else setTimeout(hidePrevious, 620)
  hero.querySelector('.hero-copy').classList.add('changed')
  segments[active].classList.add('active')
  content.forEach(element => { element.inert = Number(element.dataset.slide) !== active })
  hero.querySelector('.number').textContent = String(active + 1).padStart(2,'0')
  scheduleSlide()
}

hero.querySelectorAll('[data-move]').forEach(button => {
  button.addEventListener('click', () => move(Number(button.dataset.move)))
})
hero.querySelector('.controls').addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') move(-1)
  if (event.key === 'ArrowRight') move(1)
})
let start
hero.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null
}, {passive:true})
hero.addEventListener('touchend', event => {
  if (!start) return
  const dx = event.changedTouches[0].clientX - start.clientX
  const dy = event.changedTouches[0].clientY - start.clientY
  if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.8)) move(dx > 0 ? -1 : 1)
  start = null
}, {passive:true})

const markets = document.querySelectorAll('[data-market]')
const panels = document.querySelectorAll('[data-market-panel]')
function chooseRegion(region) {
  markets.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.market === region)))
  panels.forEach(panel => { panel.hidden = panel.dataset.marketPanel !== region })
}
markets.forEach(button => button.addEventListener('click', () => chooseRegion(button.dataset.market)))

document.querySelectorAll('[data-detail]').forEach(button => {
  button.addEventListener('click', () => document.getElementById('detail-' + button.dataset.detail).showModal())
})
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
  })
})

const request = document.querySelector('#request')
const form = request.querySelector('form')
const submit = form.querySelector('button')
const phone = form.elements.phone
const statusText = form.querySelector('.status')
const thanks = request.querySelector('.thanks')

document.querySelectorAll('[data-request]').forEach(button => {
  button.addEventListener('click', () => {
    button.closest('dialog')?.close()
    if (!submit.disabled) {
      request.setAttribute('aria-labelledby', 'request-title')
      request.querySelector('.request-body').hidden = false
      thanks.hidden = true
      const selected = hero.querySelector('.primary:not([inert])')
      form.elements.service.value = button.matches('.contact-link')
        ? selected.dataset.request || button.dataset.request
        : button.dataset.request
      statusText.textContent = ''
    }
    request.showModal()
  })
})
thanks.querySelector('button').addEventListener('click', () => request.close())
phone.addEventListener('input', () => phone.setCustomValidity(''))

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (submit.disabled) return
  const digits = phone.value.replace(/\D/g,'')
  if (!/^\+?[0-9 ()-]+$/.test(phone.value.trim()) || digits.length < 9 || digits.length > 15) {
    phone.setCustomValidity('Проверьте номер. Укажите от 9 до 15 цифр.')
    phone.reportValidity()
    return
  }

  const data = Object.fromEntries(new FormData(form))
  data.phone = phone.value.trim()
  const labels = {
    400: 'Проверьте введённые данные и отправьте ещё раз.',
    429: 'Похожая заявка уже поступала или превышен лимит. Подождите несколько минут.',
    503: 'Приём заявок временно недоступен. Попробуйте позже.',
  }
  statusText.textContent = ''
  submit.disabled = true
  submit.querySelector('span').textContent = 'Отправляем…'
  try {
    if (!form.hasAttribute('data-demo')) {
      const response = await fetch('/api/request', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(12000),
        redirect: 'error',
      })
      if (!response.ok || (await response.json()).ok !== true) {
        statusText.textContent = labels[response.status] || 'Не удалось подтвердить отправку. Попробуйте позже.'
        return
      }
    }
    form.reset()
    request.querySelector('.request-body').hidden = true
    thanks.hidden = false
    request.setAttribute('aria-labelledby', 'success-title')
    thanks.querySelector('h2').focus()
  } catch {
    statusText.textContent = 'Не удалось подтвердить отправку. Проверьте соединение и попробуйте позже.'
  } finally {
    submit.disabled = false
    submit.querySelector('span').textContent = 'Отправить заявку'
  }
})
