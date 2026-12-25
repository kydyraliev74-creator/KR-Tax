import { useEffect, useMemo, useRef, useState } from 'react'
import { t } from '../shared/i18n/i18n.js'
import { placeName } from '../shared/i18n/places.js'

const TILE_SIZE = 256
const geocodeCache = new Map()
let lastGeocodeAt = 0

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

async function geocode(query, signal) {
  if (geocodeCache.has(query)) return geocodeCache.get(query)

  const delay = Math.max(0, 1100 - (Date.now() - lastGeocodeAt))
  if (delay) await wait(delay)
  if (signal.aborted) throw new DOMException('Request cancelled', 'AbortError')

  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    format: 'jsonv2',
    limit: '1',
    countrycodes: 'kg',
    q: query,
  }).toString()
  lastGeocodeAt = Date.now()

  const response = await fetch(url, {
    signal,
    headers: { 'Accept-Language': 'ru' },
  })
  if (!response.ok) throw new Error(t('Не удалось получить координаты из сервиса карты.'))

  const results = await response.json()
  if (!results.length) throw new Error(t('Не удалось найти точку «{place}» на карте.', { place: placeName(query.split(',')[0]) }))

  const point = { lat: Number(results[0].lat), lon: Number(results[0].lon) }
  geocodeCache.set(query, point)
  return point
}

function project(point, zoom) {
  const scale = TILE_SIZE * 2 ** zoom
  const latitude = Math.max(-85.05112878, Math.min(85.05112878, point.lat)) * Math.PI / 180
  return {
    x: (point.lon + 180) / 360 * scale,
    y: (1 - Math.log(Math.tan(latitude) + 1 / Math.cos(latitude)) / Math.PI) / 2 * scale,
  }
}

function getFitZoom(points, width, height) {
  for (let zoom = 17; zoom >= 4; zoom -= 1) {
    const projected = points.map((point) => project(point, zoom))
    const xs = projected.map((point) => point.x)
    const ys = projected.map((point) => point.y)
    if (Math.max(...xs) - Math.min(...xs) <= width - 96 &&
      Math.max(...ys) - Math.min(...ys) <= height - 80) return zoom
  }
  return 4
}

function getMapLayout(routeData, width, height, zoomOffset, pan, userLocation) {
  if (!width || !height) return null

  const routePoints = routeData
    ? routeData.routes.flatMap((route) => route.geometry.coordinates.map(([lon, lat]) => ({ lat, lon })))
    : []
  const points = routeData ? [routeData.origin, routeData.destination, ...routePoints] : []
  if (userLocation) points.push(userLocation)
  if (!points.length) points.push({ lat: 41.5, lon: 74.5 })
  const fitZoom = routeData || userLocation
    ? points.length > 1 ? getFitZoom(points, width, height) : 13
    : 5
  const zoom = Math.max(4, Math.min(17, fitZoom + zoomOffset))
  const projectedPoints = points.map((point) => project(point, zoom))
  const xs = projectedPoints.map((point) => point.x)
  const ys = projectedPoints.map((point) => point.y)
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2
  const centerY = (Math.min(...ys) + Math.max(...ys)) / 2
  const left = centerX - width / 2 - pan.x
  const top = centerY - height / 2 - pan.y
  const tileStartX = Math.floor(left / TILE_SIZE)
  const tileEndX = Math.floor((left + width) / TILE_SIZE)
  const tileStartY = Math.floor(top / TILE_SIZE)
  const tileEndY = Math.floor((top + height) / TILE_SIZE)
  const tiles = []
  const worldTileCount = 2 ** zoom

  for (let tileY = tileStartY; tileY <= tileEndY; tileY += 1) {
    if (tileY < 0 || tileY >= worldTileCount) continue
    for (let tileX = tileStartX; tileX <= tileEndX; tileX += 1) {
      const wrappedX = ((tileX % worldTileCount) + worldTileCount) % worldTileCount
      tiles.push({
        key: `${zoom}/${wrappedX}/${tileY}`,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png`,
        left: tileX * TILE_SIZE - left,
        top: tileY * TILE_SIZE - top,
      })
    }
  }

  const paths = (routeData?.routes || []).map((route) => route.geometry.coordinates
    .map(([lon, lat]) => {
      const point = project({ lat, lon }, zoom)
      return `${point.x - left},${point.y - top}`
    })
    .join(' '))

  const marker = (point) => {
    const projected = project(point, zoom)
    return { x: projected.x - left, y: projected.y - top }
  }

  return {
    width,
    height,
    zoom,
    tiles,
    paths,
    origin: routeData ? marker(routeData.origin) : null,
    destination: routeData ? marker(routeData.destination) : null,
    userLocation: userLocation ? marker(userLocation) : null,
  }
}

function RouteMap({ from, to, oblast, district }) {
  const mapElement = useRef(null)
  const dragStart = useRef(null)
  const locationWatch = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [zoomOffset, setZoomOffset] = useState(0)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [userLocation, setUserLocation] = useState(null)
  const [routeData, setRouteData] = useState(null)
  const [mapError, setMapError] = useState('')
  const [locationMessage, setLocationMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!mapElement.current) return undefined

    const updateSize = () => {
      const { width, height } = mapElement.current.getBoundingClientRect()
      setSize({
        width: Math.round(width),
        height: Math.round(height),
      })
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(mapElement.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => () => {
    if (locationWatch.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(locationWatch.current)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal

    async function loadRoute() {
      setLoading(true)
      setMapError('')
      setRouteData(null)
      try {
        const originQuery = `${from}, Кыргызстан`
        const origin = await geocode(originQuery, signal)
        const destinationQueries = [
          [to, district, oblast, 'Кыргызстан'],
          [to, oblast, 'Кыргызстан'],
          [to, 'Кыргызстан'],
        ].map((parts) => parts.filter(Boolean).join(', '))
        let destination
        let lastError
        for (const query of [...new Set(destinationQueries)]) {
          try {
            destination = await geocode(query, signal)
            break
          } catch (error) {
            if (signal.aborted || error.name === 'AbortError') throw error
            lastError = error
          }
        }
        if (!destination) throw lastError || new Error(t('Не удалось определить конечную точку маршрута.'))
        const url = new URL(`https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}`)
        url.search = new URLSearchParams({
          alternatives: '3',
          overview: 'full',
          geometries: 'geojson',
          steps: 'false',
        }).toString()
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error(t('Не удалось построить маршрут.'))

        const result = await response.json()
        if (result.code !== 'Ok' || !result.routes?.length) throw new Error(t('Для этой пары точек маршрут не найден.'))
        if (!signal.aborted) setRouteData({ origin, destination, routes: result.routes })
      } catch (error) {
        if (!signal.aborted) {
          setMapError(error instanceof Error ? error.message : t('Не удалось загрузить маршрут.'))
        }
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }

    loadRoute()
    return () => controller.abort()
  }, [from, to, oblast, district])

  const layout = useMemo(
    () => getMapLayout(routeData, size.width, size.height, zoomOffset, pan, userLocation),
    [routeData, size, zoomOffset, pan, userLocation],
  )

  function toggleLocation() {
    if (locationWatch.current !== null) {
      navigator.geolocation.clearWatch(locationWatch.current)
      locationWatch.current = null
      setIsLocating(false)
      setUserLocation(null)
      setLocationMessage('')
      return
    }

    if (!navigator.geolocation) {
      setLocationMessage(t('Браузер не поддерживает определение местоположения.'))
      return
    }

    setLocationMessage(t('Определяем ваше местоположение…'))
    try {
      locationWatch.current = navigator.geolocation.watchPosition(
        ({ coords }) => {
          setUserLocation({ lat: coords.latitude, lon: coords.longitude })
          setLocationMessage('')
        },
        (error) => {
          if (locationWatch.current !== null) {
            navigator.geolocation.clearWatch(locationWatch.current)
            locationWatch.current = null
          }
          setIsLocating(false)
          const messages = {
            1: 'Разрешите доступ к местоположению в настройках браузера.',
            2: 'Не удалось определить местоположение. Проверьте GPS или сеть.',
            3: 'Определение местоположения заняло слишком много времени.',
          }
          setLocationMessage(t(messages[error.code] || 'Не удалось определить местоположение.'))
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
      )
      setIsLocating(true)
    } catch {
      locationWatch.current = null
      setIsLocating(false)
      setLocationMessage(t('Не удалось включить определение местоположения.'))
    }
  }

  function startDragging(event) {
    if (event.button !== 0 || event.target.closest('button, a')) return
    event.preventDefault()
    dragStart.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDragging(true)
  }

  function dragMap(event) {
    const start = dragStart.current
    if (!start || start.pointerId !== event.pointerId) return
    setPan({
      x: start.panX + event.clientX - start.pointerX,
      y: start.panY + event.clientY - start.pointerY,
    })
  }

  function stopDragging(event) {
    const start = dragStart.current
    if (!start || start.pointerId !== event.pointerId) return
    dragStart.current = null
    setIsDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function panWithKeyboard(event) {
    if (event.target !== event.currentTarget) return
    const movement = {
      ArrowLeft: { x: 80, y: 0 },
      ArrowRight: { x: -80, y: 0 },
      ArrowUp: { x: 0, y: 80 },
      ArrowDown: { x: 0, y: -80 },
    }[event.key]
    if (!movement) return
    event.preventDefault()
    setPan((current) => ({ x: current.x + movement.x, y: current.y + movement.y }))
  }

  return (
    <div
      className={`route-map-canvas${isDragging ? ' is-dragging' : ''}`}
      ref={mapElement}
      role="region"
      tabIndex={0}
      aria-label={t('Карта маршрута из {from} в {to}. Перетащите карту или используйте стрелки на клавиатуре.', { from: placeName(from), to: placeName(to) })}
      title={t('Перетащите карту, чтобы переместить её')}
      onPointerDown={startDragging}
      onPointerMove={dragMap}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onLostPointerCapture={() => {
        dragStart.current = null
        setIsDragging(false)
      }}
      onKeyDown={panWithKeyboard}
    >
      {layout && (
        <>
          <div className="route-map-tiles" aria-hidden="true">
            {layout.tiles.map((tile) => (
              <img
                key={tile.key}
                src={tile.url}
                alt=""
                draggable="false"
                style={{ left: tile.left, top: tile.top }}
              />
            ))}
          </div>
          <svg className="route-map-overlay" viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
            {layout.paths.slice(1).map((path, index) => (
              <polyline key={`alternative-${index}`} points={path} className="route-line-alternative" />
            ))}
            {layout.paths[0] && <polyline points={layout.paths[0]} className="route-line-primary" />}
            {layout.origin && (
              <g transform={`translate(${layout.origin.x} ${layout.origin.y})`} className="route-map-marker">
                <circle r="13" />
                <text y="4">A</text>
              </g>
            )}
            {layout.destination && (
              <g transform={`translate(${layout.destination.x} ${layout.destination.y})`} className="route-map-marker route-map-marker-end">
                <circle r="13" />
                <text y="4">B</text>
              </g>
            )}
            {layout.userLocation && (
              <g transform={`translate(${layout.userLocation.x} ${layout.userLocation.y})`} className="route-map-user-marker">
                <circle className="user-location-pulse" r="15" />
                <circle className="user-location-dot" r="8" />
                <circle className="user-location-center" r="3" />
              </g>
            )}
          </svg>
        </>
      )}
      <div className="route-map-zoom" aria-label={t('Управление масштабом карты')}>
        <button type="button" aria-label={t('Увеличить карту')} onClick={() => setZoomOffset((zoom) => Math.min(5, zoom + 1))}>+</button>
        <button type="button" aria-label={t('Уменьшить карту')} onClick={() => setZoomOffset((zoom) => Math.max(-4, zoom - 1))}>−</button>
        <button type="button" aria-label={t('Вернуть маршрут в центр карты')} onClick={() => setPan({ x: 0, y: 0 })}>⌖</button>
      </div>
      <button
        type="button"
        className={`route-map-location${isLocating ? ' is-active' : ''}`}
        aria-label={isLocating ? t('Отключить моё местоположение') : t('Показать моё местоположение')}
        aria-pressed={isLocating}
        title={isLocating ? t('Отключить местоположение') : t('Показать моё местоположение')}
        onClick={toggleLocation}
      >
        <span aria-hidden="true">◎</span>
      </button>
      {routeData && routeData.routes.length > 1 && (
        <div className="route-map-legend">
          <span><i className="route-legend-primary" /> {t('Основной маршрут')}</span>
          <span><i className="route-legend-alternative" /> {t('Альтернативный')}</span>
        </div>
      )}
      {(loading || mapError || locationMessage) && (
        <div className="route-map-message" role="status">
          {loading ? t('Загружаем маршрут…') : mapError || locationMessage}
        </div>
      )}
      <div className="route-map-attribution">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
      </div>
    </div>
  )
}

export default RouteMap
