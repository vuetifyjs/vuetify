// Components
import { VList } from '@/components/VList'
import { VTreeview } from '@/components/VTreeview'
import { VSortGroup } from '@/labs/VSortGroup'

// Utilities
import { render, screen, userEvent, waitAnimationFrame } from '@test'
import { nextTick, ref, shallowRef } from 'vue'

function center (el: Element) {
  const rect = el.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

async function drag (from: Element, to: Element, offset = { x: 0, y: 0 }) {
  const start = center(from)
  const end = center(to)
  const init = (x: number, y: number) => ({ bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: x, clientY: y })
  from.dispatchEvent(new PointerEvent('pointerdown', init(start.x, start.y)))
  for (let step = 1; step <= 5; step++) {
    const x = start.x + (end.x + offset.x - start.x) * step / 5
    const y = start.y + (end.y + offset.y - start.y) * step / 5
    document.dispatchEvent(new PointerEvent('pointermove', init(x, y)))
    await waitAnimationFrame()
  }
  document.dispatchEvent(new PointerEvent('pointerup', init(end.x + offset.x, end.y + offset.y)))
  await nextTick()
}

const titles = () => [...document.querySelectorAll('.v-list-item-title')].map(el => el.textContent)
const row = (text: string) => screen.getByText(text).closest<HTMLElement>('[data-sortable-index]')!

function tasks () {
  return ['A', 'B', 'C', 'D'].map(title => ({ title, value: title }))
}

describe('sortable', () => {
  it('reorders a VList and reports neighbours, not indices', async () => {
    const items = ref(tasks())
    const onMove = vi.fn()
    render(() => <VList v-model:items={ items.value } sortable onMove={ onMove } />)

    await drag(row('A'), row('C'), { x: 0, y: 10 })

    expect(items.value.map(item => item.title)).toStrictEqual(['B', 'C', 'A', 'D'])
    expect(onMove).toHaveBeenCalledTimes(1)
    const move = onMove.mock.calls[0][0]
    expect(move.items.map((item: any) => item.title)).toStrictEqual(['A'])
    expect(move.to.after.title).toBe('C')
    expect(move.to.before.title).toBe('D')
  })

  it('anchors the idle line to the dragged item in a horizontal group', async () => {
    const items = ref(['A', 'B', 'C'].map(title => ({ id: title, title })))
    render(() => (
      <VSortGroup v-model={ items.value } dropIndicator="line" itemValue="id" orientation="horizontal" style="display: flex; gap: 12px">
        {{ default: ({ item }: { item: { title: string } }) => <div style="width: 80px; height: 40px">{ item.title }</div> }}
      </VSortGroup>
    ))
    const source = row('B')
    const start = center(source)
    const init = (x: number) => ({ bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: x, clientY: start.y })
    source.dispatchEvent(new PointerEvent('pointerdown', init(start.x)))
    document.dispatchEvent(new PointerEvent('pointermove', init(start.x + 8)))
    await waitAnimationFrame()

    const line = document.querySelector('.v-sortable-indicator--idle')
    const classes = [...line?.classList ?? []]
    const rect = line?.getBoundingClientRect()
    document.dispatchEvent(new PointerEvent('pointerup', init(start.x + 8)))

    expect(classes).toContain('v-sortable-indicator--vertical')
    expect(Math.abs(rect!.left + rect!.width / 2 - source.getBoundingClientRect().left)).toBeLessThan(2)
  })

  it('slides rows around the placeholder and glides the drop into its slot', async () => {
    const items = ref(['A', 'B', 'C', 'D'].map(title => ({ id: title, title })))
    render(() => (
      // vitest skips stylesheets, the duration normally comes from sortable.sass
      <VSortGroup v-model={ items.value } itemValue="id" style="--v-sortable-duration: 200ms">
        {{ default: ({ item }: { item: { title: string } }) => <div style="height: 40px">{ item.title }</div> }}
      </VSortGroup>
    ))
    const sliding = () => [...document.querySelectorAll('[data-sortable-index]')]
      .filter(row => row.getAnimations().some(animation => animation.id === 'v-sortable-motion'))
      .map(row => row.textContent)
    const source = row('A')
    const start = center(source)
    const end = center(row('C'))
    const init = (y: number) => ({ bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: start.x, clientY: y })
    source.dispatchEvent(new PointerEvent('pointerdown', init(start.y)))
    for (let step = 1; step <= 5; step++) {
      document.dispatchEvent(new PointerEvent('pointermove', init(start.y + (end.y + 10 - start.y) * step / 5)))
      await waitAnimationFrame()
    }
    const slidAside = sliding()
    document.dispatchEvent(new PointerEvent('pointerup', init(end.y + 10)))
    await nextTick()
    await nextTick()

    expect(slidAside).toEqual(expect.arrayContaining(['B', 'C']))
    expect(items.value.map(item => item.title)).toStrictEqual(['B', 'C', 'A', 'D'])
    expect(sliding()).toContain('A')
  })

  it('keeps slides running while the target holds and commits it on release outside', async () => {
    const items = ref(['A', 'B', 'C', 'D'].map(title => ({ id: title, title })))
    render(() => (
      // vitest skips stylesheets, the duration normally comes from sortable.sass
      <VSortGroup v-model={ items.value } itemValue="id" style="--v-sortable-duration: 1000ms; width: 200px">
        {{ default: ({ item }: { item: { title: string } }) => <div style="height: 40px">{ item.title }</div> }}
      </VSortGroup>
    ))
    const slide = (text: string) => row(text).getAnimations().find(animation => animation.id === 'v-sortable-motion')
    const source = row('A')
    const start = center(source)
    const end = center(row('C'))
    const init = (x: number, y: number) => ({ bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: x, clientY: y })
    source.dispatchEvent(new PointerEvent('pointerdown', init(start.x, start.y)))
    for (let step = 1; step <= 5; step++) {
      document.dispatchEvent(new PointerEvent('pointermove', init(start.x, start.y + (end.y + 10 - start.y) * step / 5)))
      await waitAnimationFrame()
    }
    const first = slide('B')
    // over the upper half of D, which is still the slot before D
    document.dispatchEvent(new PointerEvent('pointermove', init(start.x + 2, end.y + 30)))
    await waitAnimationFrame()
    const kept = slide('B') === first
    document.dispatchEvent(new PointerEvent('pointermove', init(start.x + 600, end.y + 30)))
    await waitAnimationFrame()
    document.dispatchEvent(new PointerEvent('pointerup', init(start.x + 600, end.y + 30)))
    await nextTick()
    await nextTick()

    expect(first).toBeDefined()
    expect(kept).toBe(true)
    expect(items.value.map(item => item.title)).toStrictEqual(['B', 'C', 'A', 'D'])
    // released 600px to the side, a full-width row still glides straight down into its slot
    expect(String((slide('A')?.effect as KeyframeEffect | null)?.getKeyframes()[0].translate)).toMatch(/^0px /)
  })

  it('glides a cancelled item home once, a new drag does not replay it', async () => {
    const items = ref(['A', 'B', 'C'].map(title => ({ id: title, title })))
    render(() => (
      // vitest skips stylesheets, the duration normally comes from sortable.sass
      <VSortGroup v-model={ items.value } itemValue="id" style="--v-sortable-duration: 1000ms">
        {{ default: ({ item }: { item: { title: string } }) => <div style="height: 40px">{ item.title }</div> }}
      </VSortGroup>
    ))
    const slide = (text: string) => row(text).getAnimations().find(animation => animation.id === 'v-sortable-motion')
    const init = (x: number, y: number) => ({ bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: x, clientY: y })
    const a = center(row('A'))
    row('A').dispatchEvent(new PointerEvent('pointerdown', init(a.x, a.y)))
    document.dispatchEvent(new PointerEvent('pointermove', init(a.x, a.y + 60)))
    await waitAnimationFrame()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    const home = slide('A')

    const b = center(row('B'))
    row('B').dispatchEvent(new PointerEvent('pointerdown', init(b.x, b.y)))
    document.dispatchEvent(new PointerEvent('pointermove', init(b.x, b.y + 6)))
    await waitAnimationFrame()
    const after = slide('A')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    expect(home).toBeDefined()
    expect(after).toBe(home)
  })

  it('moves between lists of the same group only', async () => {
    const left = ref(tasks().slice(0, 2))
    const right = ref([{ title: 'X', value: 'X' }])
    const other = ref([{ title: 'Y', value: 'Y' }])
    render(() => (
      <div>
        <VList v-model:items={ left.value } group="a" sortable />
        <VList v-model:items={ right.value } group="a" sortable />
        <VList v-model:items={ other.value } group="b" sortable />
      </div>
    ))

    await drag(row('A'), row('X'), { x: 0, y: 10 })
    expect(left.value.map(item => item.title)).toStrictEqual(['B'])
    expect(right.value.map(item => item.title)).toStrictEqual(['X', 'A'])

    await drag(row('B'), row('Y'), { x: 0, y: 10 })
    expect(left.value.map(item => item.title)).toStrictEqual(['B'])
    expect(other.value.map(item => item.title)).toStrictEqual(['Y'])
  })

  it('drops into a folder and rejects drops beyond max-depth', async () => {
    const items = ref<any[]>([
      { title: 'Root', value: 'root', children: [{ title: 'Folder', value: 'folder', children: [] }] },
      { title: 'File', value: 'file' },
      { title: 'Deep', value: 'deep', children: [{ title: 'Child', value: 'child' }] },
    ])
    render(() => <VTreeview v-model:items={ items.value } maxDepth="3" openAll sortable />)

    await drag(row('File'), row('Folder'))
    expect(items.value[0].children[0].children.map((item: any) => item.title)).toStrictEqual(['File'])

    // Deep has a child, so inside Folder (level 3) it would need level 4
    await drag(row('Deep'), row('Folder'))
    expect(items.value.map(item => item.title)).toStrictEqual(['Root', 'Deep'])
  })

  it('keeps the indent of a nested row in the drag preview', async () => {
    const items = ref([{ title: 'Root', value: 'root', children: [{ title: 'Child', value: 'child' }] }])
    render(() => <VTreeview v-model:items={ items.value } openAll sortable />)
    const source = row('Child')
    await expect.poll(() => parseFloat(getComputedStyle(source).paddingInlineStart)).toBeGreaterThan(16)
    const start = center(source)
    const init = (y: number) => ({ bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: start.x, clientY: y })
    source.dispatchEvent(new PointerEvent('pointerdown', init(start.y)))
    document.dispatchEvent(new PointerEvent('pointermove', init(start.y + 8)))
    await waitAnimationFrame()

    const clone = document.querySelector<HTMLElement>('.v-sortable-preview > :first-child')
    const padding = clone && getComputedStyle(clone).paddingInlineStart
    document.dispatchEvent(new PointerEvent('pointerup', init(start.y + 8)))

    expect(padding).toBe(getComputedStyle(source).paddingInlineStart)
  })

  it('moves with the keyboard from the handle', async () => {
    const items = ref(tasks())
    render(() => (
      <VList v-model:items={ items.value } sortable="handle">
        {{ prepend: ({ sortable }: any) => <span { ...sortable.handleProps }>≡</span> }}
      </VList>
    ))

    const handle = row('A').querySelector<HTMLElement>('[data-sortable-handle]')!
    handle.focus()
    await userEvent.keyboard('{ }{ArrowDown}{ArrowDown}{ }')
    expect(items.value.map(item => item.title)).toStrictEqual(['B', 'C', 'A', 'D'])

    row('B').querySelector<HTMLElement>('[data-sortable-handle]')!.focus()
    await userEvent.keyboard('{Enter}{ArrowDown}{Escape}')
    expect(items.value.map(item => item.title)).toStrictEqual(['B', 'C', 'A', 'D'])
  })

  it('holds a pending move until before-move settles', async () => {
    const items = ref(tasks())
    const answer = shallowRef<(value: boolean) => void>()
    const beforeMove = () => new Promise<boolean>(resolve => answer.value = resolve)
    render(() => <VList v-model:items={ items.value } beforeMove={ beforeMove } sortable />)

    await drag(row('A'), row('C'), { x: 0, y: 10 })
    await expect.poll(titles).toStrictEqual(['B', 'C', 'A', 'D'])
    expect(items.value.map(item => item.title)).toStrictEqual(['A', 'B', 'C', 'D'])
    answer.value!(false)
    await expect.poll(titles).toStrictEqual(['A', 'B', 'C', 'D'])

    await drag(row('A'), row('C'), { x: 0, y: 10 })
    answer.value!(true)
    await expect.poll(() => items.value.map(item => item.title)).toStrictEqual(['B', 'C', 'A', 'D'])
  })
})
