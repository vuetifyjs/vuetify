// Types
import type { MapPoint, MapViewBox } from './viewport'

export type MapDotGrid = {
  view: MapViewBox
  cell: number
  columns: number
  cells: Set<number>
}

const COVERAGE_THRESHOLD = 127

// Rasterizes the source at one pixel per cell, so pixel alpha is the share of the cell covered by shapes.
// Going through an image instead of Path2D keeps every SVG feature (use, transforms, rect, polygon) working.
export async function sampleDotGrid (source: string, view: MapViewBox, columns: number): Promise<MapDotGrid> {
  const cell = view.width / columns
  const rows = Math.ceil(view.height / cell)
  const markup = new DOMParser().parseFromString(source, 'image/svg+xml')
  const root = markup.documentElement
  root.setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${rows * cell}`)
  root.setAttribute('width', String(columns))
  root.setAttribute('height', String(rows))
  root.setAttribute('preserveAspectRatio', 'none')
  const style = markup.createElementNS('http://www.w3.org/2000/svg', 'style')
  // border strokes would otherwise leave dots along coastlines and borders
  style.textContent = '* { stroke: none !important }'
  root.prepend(style)

  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(markup))}`
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = columns
  canvas.height = rows
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image, 0, 0)
  const { data } = context.getImageData(0, 0, columns, rows)
  const cells = new Set(Array.from({ length: columns * rows }, (_, i) => i).filter(i => data[i * 4 + 3] > COVERAGE_THRESHOLD))

  return { view, cell, columns, cells }
}

export function dotPosition ({ view, cell, columns }: MapDotGrid, index: number): MapPoint {
  return { x: view.x + (index % columns + 0.5) * cell, y: view.y + (Math.floor(index / columns) + 0.5) * cell }
}

// zero-length round-capped segments draw as dots, so the whole grid is one node to diff and paint
export function dotGridPath (grid: MapDotGrid) {
  return Array.from(grid.cells, index => {
    const { x, y } = dotPosition(grid, index)
    return `M${x} ${y}h0`
  }).join('')
}

export function snapToDot (grid: MapDotGrid, point: MapPoint): MapPoint {
  const column = Math.floor((point.x - grid.view.x) / grid.cell)
  const row = Math.floor((point.y - grid.view.y) / grid.cell)
  const index = row * grid.columns + column
  return column >= 0 && column < grid.columns && grid.cells.has(index) ? dotPosition(grid, index) : point
}
