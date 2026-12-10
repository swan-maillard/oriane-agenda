import { describe, expect, it } from 'vitest'
import { isOutOfView, placeFloating } from '../floating'

const viewport = { width: 1000, height: 800 }
const box = (left: number, top: number, width = 40, height = 40) => ({ left, top, width, height })
const overlaps = (
  a: ReturnType<typeof box>,
  p: { top: number; left: number },
  w: number,
  h: number,
) =>
  p.left < a.left + a.width && p.left + w > a.left && p.top < a.top + a.height && p.top + h > a.top

describe('placeFloating', () => {
  it('se place sous le déclencheur, centré', () => {
    expect(placeFloating(box(480, 100), { width: 100, height: 30 }, viewport, { gap: 4 })).toEqual({
      top: 144,
      left: 450,
      side: 'bottom',
    })
  })

  it('passe au-dessus quand la place manque en bas, sans couvrir le déclencheur', () => {
    const anchor = box(480, 760)
    const placed = placeFloating(anchor, { width: 100, height: 200 }, viewport)
    expect(placed.side).toBe('top')
    expect(overlaps(anchor, placed, 100, 200)).toBe(false)
  })

  it('reste dans la fenêtre au bord droit et au bord gauche', () => {
    expect(placeFloating(box(980, 100, 20), { width: 160, height: 30 }, viewport).left).toBe(832)
    expect(placeFloating(box(0, 100, 20), { width: 160, height: 30 }, viewport).left).toBe(8)
  })

  it('aligne sur le début ou la fin du déclencheur', () => {
    const anchor = box(400, 100, 200)
    expect(
      placeFloating(anchor, { width: 100, height: 30 }, viewport, { align: 'start' }).left,
    ).toBe(400)
    expect(placeFloating(anchor, { width: 100, height: 30 }, viewport, { align: 'end' }).left).toBe(
      500,
    )
  })

  it('à droite par défaut pour « end », à gauche quand le bord est proche', () => {
    expect(
      placeFloating(box(100, 300), { width: 120, height: 24 }, viewport, { side: 'end' }).side,
    ).toBe('end')
    expect(
      placeFloating(box(900, 300), { width: 120, height: 24 }, viewport, { side: 'end' }).side,
    ).toBe('start')
  })

  it('garde le côté demandé quand l’autre a encore moins de place', () => {
    const placed = placeFloating(box(480, 380), { width: 100, height: 600 }, viewport)
    expect(placed.side).toBe('bottom')
    expect(placed.top).toBe(192)
  })
})

describe('isOutOfView', () => {
  it('repère un déclencheur sorti de la fenêtre', () => {
    expect(isOutOfView(box(10, -50), viewport)).toBe(true)
    expect(isOutOfView(box(10, 800), viewport)).toBe(true)
    expect(isOutOfView(box(10, -20), viewport)).toBe(false)
    expect(isOutOfView(box(0, 0, 0, 0), viewport)).toBe(false)
  })
})
