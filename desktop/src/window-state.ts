export const MIN_WIDTH = 360
export const MIN_HEIGHT = 560
export const MIN_ZOOM = 0.8
export const MAX_ZOOM = 2

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface WindowState {
  x?: number
  y?: number
  width: number
  height: number
  maximized: boolean
  zoom: number
}

export const DEFAULT_STATE: WindowState = { width: 1200, height: 800, maximized: false, zoom: 1 }

const num = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

export function clampZoom(zoom: number): number {
  return Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)) * 100) / 100
}

/** Turns whatever was read from disk into a state that fits the current displays. */
export function sanitizeState(saved: unknown, workAreas: Rect[]): WindowState {
  const raw = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>
  const state: WindowState = {
    width: Math.max(MIN_WIDTH, num(raw.width) ? Math.round(raw.width) : DEFAULT_STATE.width),
    height: Math.max(MIN_HEIGHT, num(raw.height) ? Math.round(raw.height) : DEFAULT_STATE.height),
    maximized: raw.maximized === true,
    zoom: num(raw.zoom) ? clampZoom(raw.zoom) : 1,
  }
  if (num(raw.x) && num(raw.y)) {
    const rect = {
      x: Math.round(raw.x),
      y: Math.round(raw.y),
      width: state.width,
      height: state.height,
    }
    if (workAreas.some((area) => overlaps(rect, area))) {
      state.x = rect.x
      state.y = rect.y
    }
  }
  return state
}

/** The title bar must stay reachable: at least 100 px across and 50 px down inside a display. */
function overlaps(rect: Rect, area: Rect): boolean {
  const across = Math.min(rect.x + rect.width, area.x + area.width) - Math.max(rect.x, area.x)
  const down = Math.min(rect.y + rect.height, area.y + area.height) - Math.max(rect.y, area.y)
  return across >= 100 && down >= 50
}
