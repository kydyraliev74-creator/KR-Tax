// Рисует картинки для демо-режима (SVG → data-URL): машины в разных пейзажах, салон,
// портреты водителей и обложки новостей. Всё нарисовано кодом — никаких чужих фото.

function toDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, ' '))}`
}

// Детерминированный «случайный» генератор: одинаковый seed — одинаковая картинка.
export function seeded(seed) {
  let value = seed * 9301 + 49297
  return () => {
    value = (value * 9301 + 49297) % 233280
    return value / 233280
  }
}

/* ---------------------------- Пейзажи ---------------------------- */

const SCENES = {
  mountains: { sky: ['#9fd3ff', '#e9f6ff'], far: '#a9c4d6', mid: '#6f9f7e', near: '#4f8a5d', road: '#5d6366', snow: true },
  sunset: { sky: ['#ff9a62', '#ffd39b'], far: '#b0708a', mid: '#7a4f73', near: '#4a3557', road: '#3d3640', sun: '#fff1c9' },
  lake: { sky: ['#8ccaf7', '#e8f6ff'], far: '#b9cfe0', mid: '#8fb4c9', near: '#6c9a7a', road: '#666c70', lake: '#3d9bd6', snow: true },
  city: { sky: ['#bcd9f0', '#f2f7fb'], far: '#a7b6c4', mid: '#8b9aa8', near: '#77838f', road: '#55595e', city: true },
  night: { sky: ['#0d1b3a', '#2b3f6e'], far: '#24325a', mid: '#1b2747', near: '#141d36', road: '#1f2230', stars: true, moon: true },
  steppe: { sky: ['#a8d8ff', '#fff8e6'], far: '#c9c08f', mid: '#b4a96b', near: '#9a8f4f', road: '#6b6658' },
}

function sceneLayers(name, rand) {
  const s = SCENES[name]
  const peaks = (base, height, count, jitter) => {
    let d = `M0 ${base}`
    const step = 800 / count
    for (let i = 0; i <= count; i += 1) {
      const x = i * step
      const y = base - height * (0.45 + rand() * jitter)
      d += ` L${(x - step / 2).toFixed(0)} ${y.toFixed(0)} L${x.toFixed(0)} ${(base - height * 0.15).toFixed(0)}`
    }
    return `${d} L800 ${base} L800 500 L0 500 Z`
  }
  let out = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[0]}"/><stop offset="1" stop-color="${s.sky[1]}"/></linearGradient></defs>
    <rect width="800" height="500" fill="url(#sky)"/>`
  if (s.stars) {
    for (let i = 0; i < 40; i += 1) out += `<circle cx="${(rand() * 800).toFixed(0)}" cy="${(rand() * 220).toFixed(0)}" r="${(rand() * 1.6 + 0.4).toFixed(1)}" fill="#fff" opacity="${(0.4 + rand() * 0.6).toFixed(2)}"/>`
  }
  if (s.moon) out += '<circle cx="640" cy="90" r="34" fill="#fdf6d8"/><circle cx="626" cy="82" r="30" fill="#24325a" opacity="0.25"/>'
  if (s.sun) out += '<circle cx="560" cy="210" r="70" fill="#fff1c9" opacity="0.9"/>'
  out += `<path d="${peaks(300, 190, 7, 0.6)}" fill="${s.far}"/>`
  if (s.snow) out += `<path d="${peaks(300, 190, 7, 0.6)}" fill="#fff" opacity="0.18"/>`
  if (s.city) {
    for (let x = 10; x < 800; x += 46 + rand() * 20) {
      const h = 60 + rand() * 120
      out += `<rect x="${x.toFixed(0)}" y="${(330 - h).toFixed(0)}" width="${(34 + rand() * 18).toFixed(0)}" height="${h.toFixed(0)}" rx="3" fill="${s.mid}"/>`
      for (let wy = 330 - h + 12; wy < 320; wy += 18) out += `<rect x="${(x + 8).toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="8" fill="#e9f1f7" opacity="0.6"/>`
    }
  } else {
    out += `<path d="${peaks(340, 120, 5, 0.5)}" fill="${s.mid}"/>`
  }
  if (s.lake) out += '<rect x="0" y="330" width="800" height="40" fill="#3d9bd6"/><rect x="0" y="336" width="800" height="3" fill="#fff" opacity="0.35"/>'
  out += `<path d="M0 360 Q200 340 400 358 T800 352 L800 500 L0 500 Z" fill="${s.near}"/>
    <rect x="0" y="396" width="800" height="104" fill="${s.road}"/>
    <rect x="0" y="396" width="800" height="5" fill="#000" opacity="0.15"/>`
  for (let x = 20; x < 800; x += 90) out += `<rect x="${x}" y="452" width="50" height="7" rx="3" fill="#f4f1e6" opacity="0.85"/>`
  return out
}

/* ---------------------------- Машины ---------------------------- */

// Силуэты кузовов (вид сбоку, капот справа). Колёса — в точках WHEELS.
const BODIES = {
  sedan: {
    body: 'M108 360 L116 314 Q124 292 158 287 L282 276 Q334 214 384 210 L522 210 Q574 212 612 276 L684 290 Q712 297 714 330 L714 358 Q714 372 700 372 L622 372 A54 54 0 0 0 518 372 L284 372 A54 54 0 0 0 180 372 L122 372 Q108 372 108 360 Z',
    windows: ['M304 276 Q342 226 386 222 L446 222 L446 276 Z', 'M460 222 L516 222 Q556 224 590 276 L460 276 Z'],
  },
  hatch: {
    body: 'M118 360 L122 306 Q130 288 166 284 L292 274 Q340 214 392 210 L566 210 Q606 214 640 292 L664 304 Q670 330 670 360 Q670 372 656 372 L622 372 A54 54 0 0 0 518 372 L284 372 A54 54 0 0 0 180 372 L132 372 Q118 372 118 360 Z',
    windows: ['M312 274 Q350 226 394 222 L460 222 L460 274 Z', 'M474 222 L560 222 Q590 230 616 284 L474 278 Z'],
  },
  suv: {
    body: 'M106 360 L110 302 Q116 280 150 276 L250 270 Q290 196 332 192 L592 192 Q632 196 652 270 L692 282 Q714 290 714 322 L714 358 Q714 374 700 374 L622 374 A56 56 0 0 0 514 374 L286 374 A56 56 0 0 0 178 374 L120 374 Q106 374 106 360 Z',
    windows: ['M270 270 Q300 206 336 204 L436 204 L436 270 Z', 'M450 204 L584 204 Q616 208 632 270 L450 270 Z'],
  },
  minivan: {
    body: 'M106 360 L110 292 Q118 270 158 262 L226 250 Q268 180 320 176 L640 176 Q690 180 702 250 L708 300 Q714 312 714 330 L714 360 Q714 374 700 374 L622 374 A56 56 0 0 0 514 374 L286 374 A56 56 0 0 0 178 374 L120 374 Q106 374 106 360 Z',
    windows: ['M244 250 Q276 192 322 188 L404 188 L404 250 Z', 'M418 188 L540 188 L540 250 L418 250 Z', 'M554 188 L636 188 Q678 192 688 250 L554 250 Z'],
  },
  van: {
    body: 'M96 366 L96 206 Q98 160 142 158 L560 158 Q604 160 624 204 L664 272 L702 286 Q716 294 716 322 L716 362 Q716 376 702 376 L622 376 A56 56 0 0 0 514 376 L286 376 A56 56 0 0 0 178 376 L110 376 Q96 376 96 366 Z',
    windows: ['M120 176 L240 176 L240 236 L120 236 Z', 'M256 176 L376 176 L376 236 L256 236 Z', 'M392 176 L512 176 L512 236 L392 236 Z', 'M528 176 L566 176 Q596 180 612 210 L646 266 L528 266 Z'],
  },
}

const WHEELS = [232, 568]

function carShape({ body, color, night }) {
  const b = BODIES[body]
  const wheel = (cx) => `<g transform="translate(${cx} 374)">
      <circle r="50" fill="#16181c"/><circle r="30" fill="#c9ced6"/><circle r="30" fill="url(#rim)"/>
      ${[0, 72, 144, 216, 288].map((a) => `<rect x="-3" y="-28" width="6" height="22" rx="3" fill="#8d949e" transform="rotate(${a})"/>`).join('')}
      <circle r="8" fill="#5b616b"/></g>`
  return `<defs>
      <linearGradient id="paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.45"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.28"/></linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8ecf7"/><stop offset="1" stop-color="#5f7c90"/></linearGradient>
      <radialGradient id="rim"><stop offset="0.6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></radialGradient>
    </defs>
    <ellipse cx="410" cy="424" rx="330" ry="20" fill="#000" opacity="0.35"/>
    ${night ? '<path d="M700 330 L800 300 L800 400 Z" fill="#fff6c2" opacity="0.35"/>' : ''}
    <path d="${b.body}" fill="${color}"/>
    <path d="${b.body}" fill="url(#paint)"/>
    ${b.windows.map((w) => `<path d="${w}" fill="url(#glass)" stroke="#1d2328" stroke-width="5" stroke-linejoin="round"/>`).join('')}
    <path d="M150 318 L690 318" stroke="#000" stroke-opacity="0.18" stroke-width="3"/>
    <rect x="420" y="296" width="34" height="7" rx="3" fill="#000" opacity="0.35"/>
    <rect x="300" y="296" width="34" height="7" rx="3" fill="#000" opacity="0.35"/>
    <ellipse cx="700" cy="312" rx="14" ry="9" fill="#fff8d6"/>
    <rect x="104" y="300" width="14" height="22" rx="4" fill="#d6332f"/>
    ${WHEELS.map(wheel).join('')}`
}

// Фото машины в пейзаже. scene — ключ SCENES; body — тип кузова; color — цвет кузова.
export function carPhoto({ body, color, scene, seed = 1, plate }) {
  const rand = seeded(seed)
  const plateTag = plate
    ? `<g transform="translate(40 40)"><rect width="190" height="44" rx="8" fill="#fff" stroke="#1b1f24" stroke-width="3"/><rect x="0" y="0" width="34" height="44" rx="8" fill="#d6332f"/><text x="17" y="28" font-family="Arial" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">KG</text><text x="112" y="30" font-family="Arial" font-size="20" font-weight="700" fill="#1b1f24" text-anchor="middle">${plate}</text></g>`
    : ''
  return toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">${sceneLayers(scene, rand)}${carShape({ body, color, night: scene === 'night' })}${plateTag}</svg>`)
}

// «Фото салона»: ряды кресел, вид от задней двери.
export function interiorPhoto({ seats = 'beige', seed = 1 }) {
  const rand = seeded(seed)
  const colors = { beige: ['#d9c3a0', '#b89d74'], black: ['#3a3d44', '#24262b'], gray: ['#9aa1aa', '#767d86'], brown: ['#8a5a3c', '#6b432b'] }
  const [c1, c2] = colors[seats] || colors.beige
  const seat = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-60" y="-120" width="120" height="150" rx="26" fill="${c1}"/><rect x="-60" y="-120" width="120" height="150" rx="26" fill="url(#shade)"/><rect x="-36" y="-170" width="72" height="54" rx="18" fill="${c2}"/><rect x="-70" y="20" width="140" height="44" rx="16" fill="${c2}"/></g>`
  let rows = ''
  const rowsCount = 2 + Math.floor(rand() * 2)
  for (let r = 0; r < rowsCount; r += 1) {
    const s = 0.55 + r * 0.22
    const y = 250 + r * 70
    rows += seat(400 - 160 * s, y, s) + seat(400 + 160 * s, y, s)
  }
  return toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
    <defs><linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></linearGradient>
    <linearGradient id="cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f36"/><stop offset="1" stop-color="#4a4f57"/></linearGradient></defs>
    <rect width="800" height="500" fill="url(#cab)"/>
    <path d="M150 40 L650 40 L740 200 L60 200 Z" fill="#a9d6f2" opacity="0.85"/>
    <path d="M150 40 L650 40 L740 200 L60 200 Z" fill="#fff" opacity="0.15"/>
    <rect x="40" y="200" width="720" height="40" rx="10" fill="#1d2025"/>
    <circle cx="250" cy="222" r="34" fill="none" stroke="#111" stroke-width="10"/>
    ${rows}
    <rect x="0" y="460" width="800" height="40" fill="#1b1d21"/></svg>`)
}

/* ---------------------------- Портреты ---------------------------- */

const SKIN = ['#f1c7a1', '#e2b08a', '#d49a6f', '#c48a62', '#a8714e']
const HAIR = ['#1d1a18', '#2e2420', '#3b2b22', '#4a3a2c']
const BG = ['#c9f0e1', '#ffe3a3', '#cfe0ff', '#ffd2c9', '#e5d6ff', '#d4f2c7']
const SHIRT = ['#0f6b55', '#2e5cb8', '#7a3e9d', '#c0392b', '#34495e', '#d68910', '#16a085']

// Портрет водителя. style: 'short' | 'kalpak' | 'cap' | 'long' | 'scarf'.
export function avatarPhoto({ seed = 1, style = 'short', beard = false }) {
  const rand = seeded(seed)
  const pick = (list) => list[Math.floor(rand() * list.length)]
  const skin = pick(SKIN)
  const hair = pick(HAIR)
  const bg = pick(BG)
  const shirt = pick(SHIRT)
  let top = ''
  let back = ''
  if (style === 'short') top = `<path d="M128 150 Q130 92 200 88 Q270 92 272 150 Q262 118 200 116 Q138 118 128 150 Z" fill="${hair}"/>`
  if (style === 'kalpak') top = '<path d="M122 140 Q150 50 200 40 Q250 50 278 140 Z" fill="#f7f3ea"/><path d="M122 140 L278 140 L270 118 L130 118 Z" fill="#1b1b1b"/><path d="M150 118 Q200 70 250 118" fill="none" stroke="#1b1b1b" stroke-width="5"/><path d="M200 44 L200 118" stroke="#d9d2c2" stroke-width="3"/>'
  if (style === 'cap') top = `<path d="M126 140 Q128 86 200 84 Q272 86 274 140 Z" fill="${shirt}"/><path d="M200 136 L300 140 Q300 152 286 152 L200 150 Z" fill="${shirt}" opacity="0.85"/>`
  if (style === 'long') {
    back = `<path d="M112 160 Q110 84 200 80 Q290 84 288 160 L296 300 L104 300 Z" fill="${hair}"/>`
    top = `<path d="M128 156 Q132 94 200 92 Q268 94 272 156 Q244 120 200 118 Q160 120 128 156 Z" fill="${hair}"/>`
  }
  if (style === 'scarf') {
    back = `<path d="M106 176 Q100 70 200 62 Q300 70 294 176 L310 300 L90 300 Z" fill="${pick(['#c0392b', '#2e5cb8', '#16a085', '#8e44ad'])}"/>`
    top = ''
  }
  return toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <rect width="400" height="400" fill="${bg}"/>
    ${back}
    <path d="M80 400 Q90 290 200 280 Q310 290 320 400 Z" fill="${shirt}"/>
    <path d="M176 250 L224 250 L224 300 Q200 316 176 300 Z" fill="${skin}"/>
    <ellipse cx="200" cy="176" rx="74" ry="88" fill="${skin}"/>
    <ellipse cx="126" cy="184" rx="12" ry="18" fill="${skin}"/><ellipse cx="274" cy="184" rx="12" ry="18" fill="${skin}"/>
    <ellipse cx="172" cy="176" rx="7" ry="8" fill="#1d1a18"/><ellipse cx="228" cy="176" rx="7" ry="8" fill="#1d1a18"/>
    <path d="M160 156 Q172 150 184 156 M216 156 Q228 150 240 156" stroke="${hair}" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M200 186 Q194 206 202 210" stroke="#000" stroke-opacity="0.25" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M178 226 Q200 242 222 226" stroke="#7a3b2e" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${beard ? `<path d="M134 200 Q140 262 200 266 Q260 262 266 200 Q250 244 200 246 Q150 244 134 200 Z" fill="${hair}" opacity="0.85"/>` : ''}
    ${top}</svg>`)
}

/* ---------------------------- Обложки новостей ---------------------------- */

const NEWS_ICONS = {
  map: '<path d="M300 150 L370 125 L430 150 L500 125 L500 300 L430 325 L370 300 L300 325 Z" fill="#fff" opacity="0.95"/><path d="M370 125 L370 300 M430 150 L430 325" stroke="#0f6b55" stroke-width="6"/><circle cx="455" cy="200" r="22" fill="#ffb400"/>',
  snow: '<g stroke="#fff" stroke-width="10" stroke-linecap="round"><path d="M400 120 L400 300 M322 165 L478 255 M322 255 L478 165"/></g>',
  bag: '<rect x="320" y="160" width="160" height="130" rx="20" fill="#ffb400"/><rect x="360" y="130" width="80" height="40" rx="14" fill="none" stroke="#fff" stroke-width="10"/><rect x="320" y="205" width="160" height="12" fill="#000" opacity="0.15"/>',
  people: '<circle cx="350" cy="170" r="34" fill="#fff"/><circle cx="450" cy="170" r="34" fill="#fff"/><path d="M290 300 Q300 220 350 218 Q400 220 410 300 Z M390 300 Q400 220 450 218 Q500 220 510 300 Z" fill="#fff"/>',
  shield: '<path d="M400 110 L490 145 L490 215 Q490 280 400 320 Q310 280 310 215 L310 145 Z" fill="#fff"/><path d="M360 215 L392 247 L448 185" stroke="#0f6b55" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  phone: '<rect x="350" y="100" width="110" height="210" rx="20" fill="#fff"/><rect x="364" y="124" width="82" height="150" rx="6" fill="#25d366"/><circle cx="405" cy="292" r="8" fill="#ccc"/>',
  road: '<path d="M360 330 L390 120 L410 120 L440 330 Z" fill="#fff" opacity="0.9"/><path d="M400 140 L400 170 M400 200 L400 240 M400 270 L400 320" stroke="#ffb400" stroke-width="8"/>',
  camera: '<rect x="310" y="150" width="180" height="130" rx="20" fill="#fff"/><circle cx="400" cy="215" r="42" fill="#0f6b55"/><circle cx="400" cy="215" r="24" fill="#bfe9db"/><rect x="345" y="132" width="50" height="24" rx="8" fill="#fff"/>',
  bolt: '<path d="M420 100 L330 230 L395 230 L375 330 L470 190 L405 190 Z" fill="#ffb400"/>',
  star: '<path d="M400 110 L428 180 L502 184 L444 230 L464 302 L400 262 L336 302 L356 230 L298 184 L372 180 Z" fill="#ffb400"/>',
}

export function newsCover({ scene = 'mountains', icon = 'map', seed = 1 }) {
  const rand = seeded(seed)
  return toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">${sceneLayers(scene, rand)}
    <rect width="800" height="500" fill="#0e1a17" opacity="0.25"/>
    <circle cx="400" cy="215" r="150" fill="#0e1a17" opacity="0.35"/>
    ${NEWS_ICONS[icon] || ''}</svg>`)
}
