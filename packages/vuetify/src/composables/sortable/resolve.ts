export type SortableOrientation = 'vertical' | 'horizontal' | 'grid'

export interface RenderedRow {
  index: number
  rect: DOMRect
  /** how much of the row means "drop into it" */
  into: 'none' | 'middle' | 'full'
}

export interface PointHit {
  index: number
  edge: 'before' | 'after' | 'into'
}

function distance (point: { x: number, y: number }, rect: DOMRect) {
  const dx = Math.max(rect.left - point.x, 0, point.x - rect.right)
  const dy = Math.max(rect.top - point.y, 0, point.y - rect.bottom)
  return Math.hypot(dx, dy)
}

/**
 * Rows are only the rendered ones, so this works the same for virtual lists:
 * the pointer is always over something that is on screen.
 */
export function hit (
  point: { x: number, y: number },
  rows: readonly RenderedRow[],
  orientation: SortableOrientation,
  rtl = false,
): PointHit | null {
  if (!rows.length) return null

  let row = rows[0]
  let best = Infinity
  for (const candidate of rows) {
    const d = orientation === 'grid'
      ? distance(point, candidate.rect)
      : orientation === 'vertical'
        ? Math.max(candidate.rect.top - point.y, 0, point.y - candidate.rect.bottom)
        : Math.max(candidate.rect.left - point.x, 0, point.x - candidate.rect.right)
    if (d < best) {
      best = d
      row = candidate
    }
  }

  const { rect } = row
  const vertical = orientation === 'vertical'
  let fraction = vertical
    ? (point.y - rect.top) / rect.height
    : (point.x - rect.left) / rect.width
  if (!vertical && rtl) fraction = 1 - fraction

  if (row.into === 'full' && fraction >= 0 && fraction <= 1) return { index: row.index, edge: 'into' }
  if (row.into === 'middle' && fraction >= 0.25 && fraction <= 0.75) return { index: row.index, edge: 'into' }

  return { index: row.index, edge: fraction < 0.5 ? 'before' : 'after' }
}
