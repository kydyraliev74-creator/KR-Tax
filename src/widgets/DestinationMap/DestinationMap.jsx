import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import oblastShapes from './kg-oblasts.json'
import styles from './DestinationMap.module.scss'
import { t } from '../../shared/i18n/i18n.js'
import { placeName, shortPlaceName } from '../../shared/i18n/places.js'
import { plural } from '../../shared/text.js'

const OTHER = '__other__'
const TILE = 256
const DESKTOP_PANEL = 400 // ширина боковой панели + отступ (px)

// Широта/долгота → координаты «мира» на нулевом зуме (0…256), проекция Web Mercator.
function project([lon, lat]) {
  const rad = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180
  return [
    ((lon + 180) / 360) * TILE,
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * TILE,
  ]
}

function ringArea(ring) {
  let area = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  }
  return area / 2
}

function ringCentroid(ring) {
  let x = 0
  let y = 0
  let area = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
    area += cross
    x += (ring[j][0] + ring[i][0]) * cross
    y += (ring[j][1] + ring[i][1]) * cross
  }
  return [x / (3 * area), y / (3 * area)]
}

function getBounds(rings) {
  const xs = rings.flatMap((ring) => ring.map((point) => point[0]))
  const ys = rings.flatMap((ring) => ring.map((point) => point[1]))
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

// Проецирует полигоны и считает границы и место подписи.
function prepareShape(name, shortName, polygons) {
  const rings = polygons.map((polygon) => polygon.map((ring) => ring.map(project)))
  const outer = rings.map((polygon) => polygon[0])
  const largest = outer.reduce((best, ring) => (Math.abs(ringArea(ring)) > Math.abs(ringArea(best)) ? ring : best))
  return { name, shortName, rings: rings.flat(), bounds: getBounds(outer), label: ringCentroid(largest) }
}

// Областные центры для быстрого выбора. district — район в справочнике locations,
// null — город областного значения (не входит в район).
const OBLAST_CENTERS = {
  'Баткенская область': { city: 'Баткен', district: 'Баткенский район', point: [70.819, 40.062] },
  'Джалал-Абадская область': { city: 'Джалал-Абад', district: null, point: [72.999, 40.933] },
  'Иссык-Кульская область': { city: 'Каракол', district: 'Тюпский район', point: [78.393, 42.491] },
  'Нарынская область': { city: 'Нарын', district: 'Нарынский район', point: [75.991, 41.428] },
  'Ошская область': { city: 'Ош', district: null, point: [72.798, 40.528] },
  'Таласская область': { city: 'Талас', district: 'Таласский район', point: [72.243, 42.522] },
  'Чуйская область': { city: 'Бишкек', district: null, point: [74.590, 42.875] },
}

const OBLASTS = Object.entries(oblastShapes).map(([name, polygons]) => prepareShape(name, name.replace(' область', ''), polygons))

// Границы районов (~130 КБ) подгружаются отдельным файлом при первом открытии карты.
let districtsPromise = null
function loadDistricts() {
  districtsPromise ??= import('./kg-districts.json').then(({ default: data }) => Object.fromEntries(
    Object.entries(data).map(([oblast, districts]) => [
      oblast,
      Object.entries(districts).map(([name, polygons]) => prepareShape(name, name.replace(' район', ''), polygons)),
    ]),
  ))
  return districtsPromise
}

function shapePath(rings, toScreen) {
  return rings
    .map((ring) => `M${ring.map((point) => toScreen(point).map((value) => value.toFixed(1)).join(',')).join('L')}Z`)
    .join('')
}

function cx(...classNames) {
  return classNames.filter(Boolean).join(' ')
}
const COUNTRY_BOUNDS = getBounds(OBLASTS.flatMap((oblast) => [
  [oblast.bounds.minX, oblast.bounds.minY],
  [oblast.bounds.maxX, oblast.bounds.maxY],
]).map((point) => [point]))

function getViewport(width, height) {
  if (width >= 900) return { x: DESKTOP_PANEL, y: 0, width: width - DESKTOP_PANEL, height }
  const mapHeight = Math.round(height * 0.46)
  return { x: 0, y: 0, width, height: mapHeight }
}

function fitView(bounds, size, padding) {
  const area = getViewport(size.width, size.height)
  const boundsWidth = Math.max(bounds.maxX - bounds.minX, 0.0001)
  const boundsHeight = Math.max(bounds.maxY - bounds.minY, 0.0001)
  const zoom = Math.log2(Math.min((area.width * padding) / boundsWidth, (area.height * padding) / boundsHeight))
  return {
    zoom: Math.max(2, Math.min(11, zoom)),
    cx: (bounds.minX + bounds.maxX) / 2,
    cy: (bounds.minY + bounds.maxY) / 2,
    sx: area.x + area.width / 2,
    sy: area.y + area.height / 2,
  }
}

const MIN_ZOOM = 3
const MAX_ZOOM = 14
const DRAG_THRESHOLD = 6 // px: если палец/мышь сдвинулись больше — это перетаскивание, а не нажатие

// Вид карты: плавно летит к target при смене выбора, а между выборами
// его можно двигать и масштабировать руками (update).
function animateView(viewRef, frameRef, setView, next) {
  cancelAnimationFrame(frameRef.current)
  const from = viewRef.current
  if (!next) return
  if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    viewRef.current = next
    setView(next)
    return
  }
  const started = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - started) / 550)
    const ease = 1 - (1 - t) ** 3
    const frame = Object.fromEntries(Object.keys(next).map((key) => [key, from[key] + (next[key] - from[key]) * ease]))
    viewRef.current = frame
    setView(frame)
    if (t < 1) frameRef.current = requestAnimationFrame(step)
  }
  frameRef.current = requestAnimationFrame(step)
}

function useMapView(target) {
  const [view, setView] = useState(target)
  const viewRef = useRef(target)
  const frameRef = useRef(0)

  useEffect(() => {
    const frames = frameRef
    animateView(viewRef, frames, setView, target)
    return () => cancelAnimationFrame(frames.current)
  }, [target])

  // Ручное изменение вида (перетаскивание, колесо, щипок) — без анимации.
  const update = (changer) => {
    cancelAnimationFrame(frameRef.current)
    if (!viewRef.current) return
    const next = changer(viewRef.current)
    viewRef.current = next
    setView(next)
  }

  return { view, update, recenter: () => animateView(viewRef, frameRef, setView, target) }
}

// Масштабирование вокруг точки экрана (px, py): точка под курсором остаётся на месте.
function zoomAround(view, factor, px, py) {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, view.zoom + Math.log2(factor)))
  const before = 2 ** view.zoom
  const after = 2 ** zoom
  const worldX = (px - view.sx) / before + view.cx
  const worldY = (py - view.sy) / before + view.cy
  return { ...view, zoom, cx: worldX - (px - view.sx) / after, cy: worldY - (py - view.sy) / after }
}

// Не даём увести карту далеко за пределы страны.
function clampView(view) {
  const margin = 6
  return {
    ...view,
    cx: Math.max(COUNTRY_BOUNDS.minX - margin, Math.min(COUNTRY_BOUNDS.maxX + margin, view.cx)),
    cy: Math.max(COUNTRY_BOUNDS.minY - margin, Math.min(COUNTRY_BOUNDS.maxY + margin, view.cy)),
  }
}

function matches(selected, value) {
  return !selected || selected === OTHER || value === selected
}

function DestinationMap({
  open,
  onClose,
  onShowResults,
  theme,
  locations,
  ads,
  selectedOblast,
  selectedDistrict,
  selectedSettlement,
  onOblastChange,
  onDistrictChange,
  onSettlementChange,
  onClear,
}) {
  const mapRef = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [hovered, setHovered] = useState('')
  const [failedTiles, setFailedTiles] = useState(() => new Set())
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  const [districtShapes, setDistrictShapes] = useState(null)

  const isKnownOblast = Object.prototype.hasOwnProperty.call(locations, selectedOblast)
  const districts = isKnownOblast ? Object.keys(locations[selectedOblast]).sort((a, b) => a.localeCompare(b, 'ru')) : []
  const settlements = isKnownOblast && selectedDistrict && selectedDistrict !== OTHER
    ? locations[selectedOblast][selectedDistrict] || []
    : []
  const isKnownDistrict = districts.includes(selectedDistrict)
  const isKnownSettlement = settlements.includes(selectedSettlement)
  const customOblast = selectedOblast === OTHER || (selectedOblast && !isKnownOblast)
  const customDistrict = selectedDistrict === OTHER || (selectedDistrict && !isKnownDistrict)
  const settlementValue = isKnownSettlement || !selectedSettlement ? selectedSettlement : OTHER
  const selectedShape = OBLASTS.find((oblast) => oblast.name === selectedOblast)
  const oblastDistricts = useMemo(
    () => (selectedShape && districtShapes?.[selectedShape.name]) || [],
    [districtShapes, selectedShape],
  )
  const selectedDistrictShape = oblastDistricts.find((district) => district.name === selectedDistrict)
  const center = isKnownOblast ? OBLAST_CENTERS[selectedOblast] : null
  const centerSelected = Boolean(center) && selectedSettlement === center.city
  const centerCount = center ? ads.filter((ad) => ad.oblast === selectedOblast && ad.to === center.city).length : 0

  function selectCenter() {
    if (!center) return
    if (centerSelected) {
      onDistrictChange('')
      return
    }
    // Сначала район (он сбрасывает город), затем сам город.
    onDistrictChange(center.district || '')
    onSettlementChange(center.city)
  }

  const counts = useMemo(() => {
    const byOblast = new Map()
    const byDistrict = new Map()
    ads.forEach((ad) => {
      byOblast.set(ad.oblast, (byOblast.get(ad.oblast) || 0) + 1)
      byDistrict.set(`${ad.oblast}|${ad.district}`, (byDistrict.get(`${ad.oblast}|${ad.district}`) || 0) + 1)
    })
    return { byOblast, byDistrict }
  }, [ads])
  const resultCount = ads.filter((ad) => matches(selectedOblast, ad.oblast)
    && matches(selectedDistrict, ad.district)
    && matches(selectedSettlement, ad.to)).length

  useEffect(() => {
    if (!open) return undefined
    let active = true
    loadDistricts()
      .then((data) => {
        if (active) setDistrictShapes(data)
      })
      .catch((error) => console.error('Не удалось загрузить границы районов:', error))

    const element = mapRef.current
    const updateSize = () => setSize({ width: element.clientWidth, height: element.clientHeight })
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(element)

    const handleKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', handleKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      active = false
      observer.disconnect()
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = overflow
    }
  }, [open])

  // Приближаем карту к выбранному району, иначе к области, иначе ко всей стране.
  const target = useMemo(() => {
    if (!size.width || !size.height) return null
    if (selectedDistrictShape) return fitView(selectedDistrictShape.bounds, size, 0.7)
    if (selectedShape) return fitView(selectedShape.bounds, size, 0.82)
    return fitView(COUNTRY_BOUNDS, size, 0.92)
  }, [selectedDistrictShape, selectedShape, size])
  const { view, update, recenter } = useMapView(target)
  const [dragging, setDragging] = useState(false)
  const gesture = useRef({ pointers: new Map(), moved: false, startX: 0, startY: 0, pinchDistance: 0 })
  const updateRef = useRef(update)
  useEffect(() => {
    updateRef.current = update
  })

  // Перетаскивание (мышь/палец), щипок двумя пальцами и колесо мыши.
  useEffect(() => {
    if (!open) return undefined
    const element = mapRef.current
    const state = gesture.current
    const local = (event) => {
      const rect = element.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    const pinchInfo = () => {
      const [a, b] = [...state.pointers.values()]
      return { distance: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }

    const handleDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if (event.target.closest('a, button')) return
      const point = local(event)
      state.pointers.set(event.pointerId, point)
      if (state.pointers.size === 1) {
        state.moved = false
        state.startX = point.x
        state.startY = point.y
      } else if (state.pointers.size === 2) {
        state.pinchDistance = pinchInfo().distance
        state.moved = true
      }
    }

    const handleMove = (event) => {
      const previous = state.pointers.get(event.pointerId)
      if (!previous) return
      const point = local(event)

      if (state.pointers.size >= 2) {
        const before = pinchInfo()
        state.pointers.set(event.pointerId, point)
        const after = pinchInfo()
        const factor = state.pinchDistance ? after.distance / state.pinchDistance : 1
        state.pinchDistance = after.distance
        updateRef.current((current) => {
          const zoomed = zoomAround(current, factor, after.x, after.y)
          const scale = 2 ** zoomed.zoom
          return clampView({ ...zoomed, cx: zoomed.cx - (after.x - before.x) / scale, cy: zoomed.cy - (after.y - before.y) / scale })
        })
        return
      }

      state.pointers.set(event.pointerId, point)
      if (!state.moved && Math.hypot(point.x - state.startX, point.y - state.startY) < DRAG_THRESHOLD) return
      if (!state.moved) {
        state.moved = true
        setDragging(true)
      }
      const dx = point.x - previous.x
      const dy = point.y - previous.y
      updateRef.current((current) => {
        const scale = 2 ** current.zoom
        return clampView({ ...current, cx: current.cx - dx / scale, cy: current.cy - dy / scale })
      })
    }

    const handleUp = (event) => {
      state.pointers.delete(event.pointerId)
      if (state.pointers.size < 2) state.pinchDistance = 0
      if (!state.pointers.size) setDragging(false)
    }

    const handleWheel = (event) => {
      event.preventDefault()
      const point = local(event)
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
      updateRef.current((current) => clampView(zoomAround(current, Math.exp(-delta * 0.0015), point.x, point.y)))
    }

    element.addEventListener('pointerdown', handleDown)
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      element.removeEventListener('pointerdown', handleDown)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
      element.removeEventListener('wheel', handleWheel)
      state.pointers.clear()
    }
  }, [open])

  // Нажатие (а не перетаскивание) — выбор области/района/центра.
  const onTap = (action) => () => {
    if (!gesture.current.moved) action()
  }
  const zoomBy = (factor) => update((current) => clampView(zoomAround(current, factor, current.sx, current.sy)))

  const scene = useMemo(() => {
    if (!view || !size.width) return null
    const scale = 2 ** view.zoom
    const toScreen = ([x, y]) => [(x - view.cx) * scale + view.sx, (y - view.cy) * scale + view.sy]

    // Тайлы OpenStreetMap на ближайшем целом зуме, растянутые под дробный масштаб.
    const tileZoom = Math.max(2, Math.min(15, Math.round(view.zoom)))
    const tileWorld = TILE / 2 ** tileZoom
    const tileSize = tileWorld * scale
    const leftWorld = view.cx - view.sx / scale
    const topWorld = view.cy - view.sy / scale
    const tiles = []
    const count = 2 ** tileZoom
    for (let ty = Math.floor(topWorld / tileWorld); ty <= Math.floor((topWorld + size.height / scale) / tileWorld); ty += 1) {
      if (ty < 0 || ty >= count) continue
      for (let tx = Math.floor(leftWorld / tileWorld); tx <= Math.floor((leftWorld + size.width / scale) / tileWorld); tx += 1) {
        const [left, top] = toScreen([tx * tileWorld, ty * tileWorld])
        const wrapped = ((tx % count) + count) % count
        tiles.push({ key: `${tileZoom}/${wrapped}/${ty}`, left, top })
      }
    }

    const withPath = (shape) => ({ ...shape, path: shapePath(shape.rings, toScreen), labelPoint: toScreen(shape.label) })
    return {
      tiles,
      tileSize,
      shapes: OBLASTS.map(withPath),
      districts: oblastDistricts.map(withPath),
      centerPoint: center ? toScreen(project(center.point)) : null,
    }
  }, [center, oblastDistricts, size, view])

  if (!open) return null

  const selectedOblastScene = scene?.shapes.find((shape) => shape.name === selectedOblast)
  const selectedDistrictScene = scene?.districts.find((shape) => shape.name === selectedDistrict)

  return createPortal(
    <div className={styles.overlay} data-theme={theme} role="dialog" aria-modal="true" aria-labelledby="destination-map-title">
      <div className={cx(styles.map, dragging && styles.mapDragging)} ref={mapRef}>
        {scene && (
          <>
            <div className={styles.tiles} aria-hidden="true">
              {scene.tiles.map((tile) => (failedTiles.has(tile.key) ? null : (
                <img
                  key={tile.key}
                  src={`https://tile.openstreetmap.org/${tile.key}.png`}
                  alt=""
                  draggable="false"
                  style={{ left: tile.left, top: tile.top, width: scene.tileSize + 0.5, height: scene.tileSize + 0.5 }}
                  onError={() => setFailedTiles((current) => new Set(current).add(tile.key))}
                />
              )))}
            </div>
            <svg className={styles.shapes} width={size.width} height={size.height}>
              {/* Области */}
              {scene.shapes.map((shape) => {
                const isSelected = shape.name === selectedOblast
                return (
                  <path
                    key={shape.name}
                    d={shape.path}
                    fillRule="evenodd"
                    className={cx(
                      styles.region,
                      selectedShape && !isSelected && styles.regionDimmed,
                      hovered === shape.name && !isSelected && styles.regionHover,
                    )}
                    onPointerEnter={() => setHovered(shape.name)}
                    onPointerLeave={() => setHovered('')}
                    onClick={onTap(() => onOblastChange(isSelected ? '' : shape.name))}
                  >
                    <title>{shape.name}</title>
                  </path>
                )
              })}

              {/* Районы выбранной области */}
              {scene.districts.map((shape) => {
                const isSelected = shape.name === selectedDistrict
                return (
                  <path
                    key={shape.name}
                    d={shape.path}
                    fillRule="evenodd"
                    className={cx(
                      styles.district,
                      selectedDistrictShape && !isSelected && styles.districtDimmed,
                      hovered === shape.name && !isSelected && styles.districtHover,
                    )}
                    onPointerEnter={() => setHovered(shape.name)}
                    onPointerLeave={() => setHovered('')}
                    onClick={onTap(() => onDistrictChange(isSelected ? '' : shape.name))}
                  >
                    <title>{shape.name}</title>
                  </path>
                )
              })}

              {/* Контур выбранной области */}
              {selectedOblastScene && (
                <g key={`oblast-${selectedOblastScene.name}`} pointerEvents="none">
                  {!selectedDistrictScene && <path className={styles.outlineGlow} d={selectedOblastScene.path} />}
                  <path className={cx(styles.outlineLine, selectedDistrictScene && styles.outlineThin)} d={selectedOblastScene.path} />
                </g>
              )}

              {/* Контур выбранного района */}
              {selectedDistrictScene && (
                <g key={`district-${selectedDistrictScene.name}`} pointerEvents="none">
                  <path className={styles.outlineGlow} d={selectedDistrictScene.path} />
                  <path className={cx(styles.outlineLine, styles.outlineDistrict)} d={selectedDistrictScene.path} />
                </g>
              )}

              {/* Подписи: районы внутри выбранной области, названия остальных областей */}
              {scene.shapes.filter((shape) => !(shape.name === selectedOblast && scene.districts.length)).map((shape) => (
                <text
                  key={`label-${shape.name}`}
                  x={shape.labelPoint[0]}
                  y={shape.labelPoint[1]}
                  className={cx(styles.label, shape.name === selectedOblast && styles.labelSelected)}
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {shortPlaceName(shape.name)}
                </text>
              ))}
              {scene.districts.map((shape) => (
                <text
                  key={`label-${shape.name}`}
                  x={shape.labelPoint[0]}
                  y={shape.labelPoint[1]}
                  className={cx(styles.label, styles.labelDistrict, shape.name === selectedDistrict && styles.labelSelected)}
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {shortPlaceName(shape.name)}
                </text>
              ))}

              {/* Метка областного центра */}
              {scene.centerPoint && (
                <g
                  className={cx(styles.centerMarker, centerSelected && styles.centerMarkerActive)}
                  transform={`translate(${scene.centerPoint[0].toFixed(1)} ${scene.centerPoint[1].toFixed(1)})`}
                  onClick={onTap(selectCenter)}
                  role="button"
                  aria-label={t('Областной центр: {city}', { city: placeName(center.city) })}
                >
                  <circle className={styles.centerPulse} r="14" />
                  <circle className={styles.centerDot} r="7" />
                  <text className={styles.centerLabel} y="-14" textAnchor="middle">★ {placeName(center.city)}</text>
                </g>
              )}
            </svg>
          </>
        )}
        <div className={styles.controls}>
          <button type="button" onClick={() => zoomBy(2)} aria-label={t('Приблизить')}>+</button>
          <button type="button" onClick={() => zoomBy(0.5)} aria-label={t('Отдалить')}>−</button>
          <button type="button" onClick={recenter} aria-label={t('Вернуть к выбранному')} title={t('Вернуть к выбранному')}>⌖</button>
        </div>
        <p className={styles.hint}>{t('Перетаскивайте карту · колесо или два пальца — масштаб · нажмите на область, чтобы выбрать')}</p>
        <a className={styles.attribution} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap · {t('границы')}: geoBoundaries
        </a>
      </div>

      <aside className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <small>{t('Выберите маршрут')}</small>
            <h2 id="destination-map-title">{t('Куда ехать?')}</h2>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label={t('Закрыть карту')}>×</button>
        </div>

        <div>
          <p className={styles.groupTitle}>{t('Область')}</p>
          <div className={styles.chips} role="group" aria-label={t('Области Кыргызстана')}>
            <button
              type="button"
              className={cx(styles.chip, !selectedOblast && styles.chipActive)}
              aria-pressed={!selectedOblast}
              onClick={() => onOblastChange('')}
            >
              {t('Вся страна')} <span>{ads.length}</span>
            </button>
            {Object.keys(locations).map((oblast) => (
              <button
                key={oblast}
                type="button"
                className={cx(styles.chip, selectedOblast === oblast && styles.chipActive)}
                aria-pressed={selectedOblast === oblast}
                onClick={() => onOblastChange(oblast)}
                onPointerEnter={() => setHovered(oblast)}
                onPointerLeave={() => setHovered('')}
              >
                {shortPlaceName(oblast)} <span>{counts.byOblast.get(oblast) || 0}</span>
              </button>
            ))}
            <button
              type="button"
              className={cx(styles.chip, customOblast && styles.chipActive)}
              aria-pressed={Boolean(customOblast)}
              onClick={() => onOblastChange(OTHER)}
            >
              {t('Другое…')}
            </button>
          </div>
        </div>

        {customOblast && (
          <div className={styles.fields}>
            <label>
              {t('Своя область')}
              <input value={selectedOblast === OTHER ? '' : selectedOblast} onChange={(event) => onOblastChange(event.target.value)} placeholder={t('Введите область')} />
            </label>
          </div>
        )}

        {center && (
          <button
            type="button"
            className={cx(styles.centerCard, centerSelected && styles.centerCardActive)}
            aria-pressed={centerSelected}
            onClick={selectCenter}
          >
            <span className={styles.centerIcon} aria-hidden="true">★</span>
            <span className={styles.centerText}>
              <small>{t('Областной центр')}</small>
              <strong>{placeName(center.city)}</strong>
            </span>
            <span className={styles.centerCount}>{t('{count} объявл.', { count: centerCount })}</span>
          </button>
        )}

        {isKnownOblast && (
          <div className={styles.districtGroup}>
            <p className={styles.groupTitle}>{t('Районы')} · {placeName(selectedOblast)} <b>{districts.length}</b></p>
            <div className={styles.chips} role="group" aria-label={t('Районы: {oblast}', { oblast: placeName(selectedOblast) })}>
              <button
                type="button"
                className={cx(styles.chip, styles.chipSmall, !selectedDistrict && styles.chipActive)}
                aria-pressed={!selectedDistrict}
                onClick={() => onDistrictChange('')}
              >
                {t('Все районы')}
              </button>
              {districts.map((district) => (
                <button
                  key={district}
                  type="button"
                  className={cx(styles.chip, styles.chipSmall, selectedDistrict === district && styles.chipActive)}
                  aria-pressed={selectedDistrict === district}
                  onClick={() => onDistrictChange(selectedDistrict === district ? '' : district)}
                  onPointerEnter={() => setHovered(district)}
                  onPointerLeave={() => setHovered('')}
                >
                  {shortPlaceName(district)} <span>{counts.byDistrict.get(`${selectedOblast}|${district}`) || 0}</span>
                </button>
              ))}
              <button
                type="button"
                className={cx(styles.chip, styles.chipSmall, customDistrict && styles.chipActive)}
                aria-pressed={Boolean(customDistrict)}
                onClick={() => onDistrictChange(OTHER)}
              >
                {t('Другое…')}
              </button>
            </div>
          </div>
        )}

        {(customDistrict || isKnownDistrict || (selectedSettlement && !centerSelected)) && (
          <div className={styles.fields}>
            {customDistrict && (
              <label>
                {t('Свой район')}
                <input value={selectedDistrict === OTHER ? '' : selectedDistrict} onChange={(event) => onDistrictChange(event.target.value)} placeholder={t('Введите район')} />
              </label>
            )}
            {isKnownDistrict && (
              <label>
                {t('Город / село')}
                <select value={settlementValue} onChange={(event) => onSettlementChange(event.target.value)}>
                  <option value="">{t('Все населённые пункты')}</option>
                  {settlements.map((settlement) => <option key={settlement} value={settlement}>{placeName(settlement)}</option>)}
                  <option value={OTHER}>{t('Другое…')}</option>
                </select>
              </label>
            )}
            {(selectedSettlement === OTHER || (selectedSettlement && !isKnownSettlement && !centerSelected)) && (
              <label>
                {t('Свой город / село')}
                <input value={selectedSettlement === OTHER ? '' : selectedSettlement} onChange={(event) => onSettlementChange(event.target.value)} placeholder={t('Введите населённый пункт')} />
              </label>
            )}
          </div>
        )}

        <div className={styles.actions}>
          <button type="button" className={styles.reset} onClick={onClear}>{t('Сбросить')}</button>
          <button type="button" className={styles.show} onClick={onShowResults}>
            {t('Показать {count} {ads}', { count: resultCount, ads: plural(resultCount, 'объявление', 'объявления', 'объявлений') })}
          </button>
        </div>
      </aside>
    </div>,
    document.body,
  )
}

export default DestinationMap
