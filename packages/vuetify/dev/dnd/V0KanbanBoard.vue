<template>
  <div
    :class="['board-wrap', {
      'board-wrap--moving': cardTarget || columnDrag,
      'board-wrap--keyboard': root.grabbed.value,
      'board-wrap--settling': settling,
    }]"
  >
    <div ref="board" class="board">
      <Kanban.Column
        v-for="(column, columnIndex) in columns"
        :key="column.id"
        :id="column.id"
        v-slot="{ items }"
        v-model="column.cards"
        :accept="accept[column.id]"
        :class="['column-wrap', { 'column-wrap--dragging': columnDrag?.value === column }]"
        :data-column="column.id"
        :disabled="column.locked || !!columnDrag"
        :label="column.label"
        :style="columnStyle(column, columnIndex)"
      >
        <v-sheet
          :class="['column', {
            'column--accepts': cardTarget && aimedColumn === column.id,
            'column--rejects': cardTarget && !accepts(column) && !column.cards.includes(cardTarget.card),
          }]"
          rounded="lg"
          border
        >
          <div class="column__header">
            <button
              :ref="el => handles[column.id] = el"
              :aria-label="`Move column ${column.label}, use left and right arrow keys`"
              class="column__handle"
              type="button"
              @keydown="onHandleKeydown($event, column)"
            >
              <v-icon icon="mdi-drag" size="small" />
            </button>
            <span class="text-subtitle-2">{{ column.label }}</span>
            <v-chip :color="full(column) ? 'warning' : undefined" class="ms-2" size="x-small" label>
              {{ column.limit ? `${column.cards.length} / ${column.limit}` : column.cards.length }}
            </v-chip>
            <v-spacer />
            <v-icon v-if="column.locked" icon="mdi-lock" size="x-small" />
          </div>

          <div class="lane">
            <Kanban.List class="cards">
              <Kanban.Item
                v-for="(card, index) in items"
                :key="card.id"
                :class="['card', { 'card--dragging': cardTarget?.card === card }]"
                :data-card="card.id"
                :label="card.title"
                :style="cardStyle(column, index, card)"
                :value="card"
              >
                <v-card density="compact" variant="tonal">
                  <v-card-text class="pb-2">{{ card.title }}</v-card-text>
                  <div class="card__meta">
                    <v-chip :color="tags[card.tag]" size="x-small" label>{{ card.tag }}</v-chip>
                    <v-spacer />
                    <v-avatar :color="people[card.owner]" size="22">
                      <span class="text-caption">{{ card.owner }}</span>
                    </v-avatar>
                  </div>
                </v-card>
              </Kanban.Item>
            </Kanban.List>
            <div v-if="cardPlaceholder(column)" :style="cardPlaceholder(column)" class="placeholder" />
            <div v-else-if="!column.cards.length && cardTarget?.column !== column" class="lane__empty">
              {{ column.locked ? 'Locked' : 'Drop cards here' }}
            </div>
          </div>
        </v-sheet>
      </Kanban.Column>
    </div>
    <div v-if="columnPlaceholder" :style="columnPlaceholder" class="placeholder placeholder--column" />
  </div>
</template>

<script setup>
  import { Kanban, useKanbanRoot } from '@vuetify/v0'
  import { computed, nextTick, onScopeDispose, reactive, shallowRef, useTemplateRef, watch } from 'vue'

  const columns = defineModel({ type: Array, required: true })

  const CARD_GAP = 8
  const COLUMN_GAP = 12
  const tags = { bug: 'error', feature: 'primary', chore: 'secondary' }
  const people = { AK: 'teal', JS: 'deep-purple', MR: 'orange' }

  const root = useKanbanRoot('v0:kanban')
  const { dnd } = root
  const board = useTemplateRef('board')
  const handles = reactive({})

  const drag = computed(() => dnd.active.value)
  const cardDrag = computed(() => drag.value?.type === 'item' ? drag.value : null)
  const columnDrag = computed(() => drag.value?.type === 'column' ? drag.value : null)

  // v0 Kanban has no column dragging: columns join the board's own drag context as a second drag type
  const tickets = columns.value.map(column => dnd.draggables.register({
    el: () => handles[column.id] ?? null,
    type: 'column',
    value: column,
  }))
  const boardZone = dnd.zones.register({
    el: () => board.value ?? null,
    accept: ['column'],
    orientation: 'horizontal',
    // v0 calls onDrop on the zone under the pointer even when `accept` refused the drag
    onBeforeDrop: active => active.type === 'column',
    onDrop: (active, position) => {
      const from = columns.value.indexOf(active.value)
      const slot = position.index ?? from
      moveColumn(active.value, slot > from ? slot - 1 : slot)
    },
  })
  onScopeDispose(() => {
    tickets.forEach(ticket => dnd.draggables.unregister(ticket.id))
    dnd.zones.unregister(boardZone.id)
  })

  function moveColumn (column, to) {
    if (columns.value.indexOf(column) === to) return
    const list = columns.value.filter(other => other !== column)
    list.splice(to, 0, column)
    columns.value = list
    root.kanban.columns.move(column.id, to)
  }

  function onHandleKeydown (e, column) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    const to = columns.value.indexOf(column) + step
    if (to < 0 || to >= columns.value.length) return
    moveColumn(column, to)
    root.announce(`${column.label} moved to position ${to + 1} of ${columns.value.length}`)
    nextTick(() => handles[column.id]?.focus())
  }

  // Must stay referentially stable: v0 re-publishes the pointer whenever `accept` changes, which re-renders the board
  const accept = Object.fromEntries(columns.value.map(column => [column.id, (card, from) => from === column.id || !full(column)]))

  function full (column) {
    return !!column.limit && column.cards.length >= column.limit
  }

  function accepts (column) {
    return !column.locked && !full(column)
  }

  // Positions before the drag. v0 hit-tests against rects it cached at drag start too, which is why
  // shifting cards with transforms (instead of inserting a placeholder into the list) stays stable
  const layout = shallowRef(null)
  watch(() => drag.value?.id ?? root.grabbed.value?.value, moving => {
    if (!moving || !board.value) return
    const columnEls = [...board.value.children]
    const cardEls = [...board.value.querySelectorAll('[data-card]')]
    layout.value = {
      columns: new Map(columnEls.map(el => [el.dataset.column, { left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight }])),
      cards: new Map(cardEls.map(el => [el.dataset.card, { top: el.offsetTop, height: el.offsetHeight }])),
    }
  })

  // -1 / +1 for items between the origin and the target slot, the slot index counting the dragged item
  function between (index, from, slot) {
    if (slot > from) return index > from && index < slot ? -1 : 0
    return index >= slot && index < from ? 1 : 0
  }

  const aimedColumn = computed(() => cardDrag.value ? root.pointer.value?.column : root.grabbed.value?.target.column)

  const cardTarget = computed(() => {
    const grab = root.grabbed.value
    const card = grab ? grab.value : cardDrag.value?.value.value
    if (!card || !layout.value) return null
    const source = columns.value.find(column => column.cards.includes(card))
    if (!source) return null
    const from = source.cards.indexOf(card)
    if (grab) {
      // v0's keyboard target is the final index, the slot counts the card still sitting at its origin
      const column = columns.value.find(other => other.id === grab.target.column) ?? source
      const index = grab.target.index
      return { card, source, from, column, slot: column === source && index > from ? index + 1 : index, keyboard: true }
    }
    const pointer = root.pointer.value
    const column = pointer && columns.value.find(other => other.id === pointer.column)
    if (!column) return { card, source, from, column: source, slot: from }
    return { card, source, from, column, slot: pointer.slot?.index ?? (column === source ? from : 0) }
  })

  function cardStyle (column, index, card) {
    const target = cardTarget.value
    if (!target) return undefined
    if (card === target.card) {
      if (!target.keyboard) return { transform: `translate(${cardDrag.value.delta.x}px, ${cardDrag.value.delta.y}px)` }
      const x = layout.value.columns.get(target.column.id).left - layout.value.columns.get(target.source.id).left
      const y = slotTop(target) - layout.value.cards.get(String(card.id)).top
      return { transform: `translate(${x}px, ${y}px)` }
    }
    const size = layout.value.cards.get(String(target.card.id)).height + CARD_GAP
    let offset = 0
    if (column === target.source && column === target.column) offset = between(index, target.from, target.slot) * size
    else if (column === target.source && index > target.from) offset = -size
    else if (column === target.column && index >= target.slot) offset = size
    return offset ? { transform: `translateY(${offset}px)` } : undefined
  }

  function slotTop ({ card, column, source, slot, from }) {
    const height = layout.value.cards.get(String(card.id)).height
    const rect = index => layout.value.cards.get(String(column.cards[index].id))
    if (column === source) return slot > from ? rect(slot - 1).top + rect(slot - 1).height - height : rect(slot).top
    if (slot < column.cards.length) return rect(slot).top
    return column.cards.length ? rect(slot - 1).top + rect(slot - 1).height + CARD_GAP : 0
  }

  // A keyboard-moved card glides into the slot itself, so it needs no placeholder
  function cardPlaceholder (column) {
    const target = cardTarget.value
    if (!target || target.keyboard || column !== target.column) return null
    return { top: `${slotTop(target)}px`, height: `${layout.value.cards.get(String(target.card.id)).height}px` }
  }

  function columnStyle (column, index) {
    const active = columnDrag.value
    if (!active || !layout.value) return undefined
    if (column === active.value) return { transform: `translate(${active.delta.x}px, ${active.delta.y}px)` }
    const from = columns.value.indexOf(active.value)
    const slot = boardZone.indicator.value?.index ?? from
    const offset = between(index, from, slot) * (layout.value.columns.get(active.value.id).width + COLUMN_GAP)
    return offset ? { transform: `translateX(${offset}px)` } : undefined
  }

  const columnPlaceholder = computed(() => {
    const active = columnDrag.value
    if (!active || !layout.value) return null
    const rect = index => layout.value.columns.get(columns.value[index].id)
    const from = columns.value.indexOf(active.value)
    const slot = boardZone.indicator.value?.index ?? from
    const { width, height } = rect(from)
    const left = slot > from ? rect(slot - 1).left + rect(slot - 1).width - width : rect(slot).left
    return { left: `${left}px`, width: `${width}px`, height: `${height}px` }
  })

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

  // Glide the dropped card or column from where it was let go into its new slot, or home on cancel (FLIP).
  // The pre-flush watcher still sees the moved element at its translated position
  const settling = shallowRef(false)
  watch(() => drag.value ?? root.grabbed.value, async (current, previous) => {
    if (current || !previous) return
    layout.value = null
    const selector = previous.type === 'column' ? `[data-column="${previous.value.id}"]`
      : `[data-card="${(previous.type === 'item' ? previous.value.value : previous.value).id}"]`
    const before = board.value?.querySelector(selector)?.getBoundingClientRect()
    await nextTick()
    const el = board.value?.querySelector(selector)
    if (!before || !el || reducedMotion.matches) return
    const after = el.getBoundingClientRect()
    settling.value = true
    await el.animate(
      [{ transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)` }, { transform: 'none' }],
      { duration: 220, easing: 'cubic-bezier(.2, 0, 0, 1)' },
    ).finished
    settling.value = false
  })

  // v0's pointer adapter listens on document without preventDefault, so text selection would follow the drag
  watch(() => !!drag.value, dragging => {
    document.body.style.userSelect = dragging ? 'none' : ''
    document.body.style.cursor = dragging ? 'grabbing' : ''
  })
  onScopeDispose(() => {
    document.body.style.userSelect = ''
    document.body.style.cursor = ''
  })
</script>

<style scoped>
  .board-wrap { position: relative; }
  .board { display: flex; gap: 12px; align-items: stretch; min-height: 380px; }

  .column-wrap { display: flex; width: 220px; flex: none; }
  .column-wrap--dragging { position: relative; z-index: 3; pointer-events: none; }
  .column {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 8px;
    transition: box-shadow .2s, opacity .2s, transform .15s, background-color .2s;
  }
  .column--accepts { box-shadow: inset 0 0 0 2px rgba(var(--v-theme-primary), .5); }
  .column--rejects { opacity: .5; }
  .column-wrap--dragging > .column {
    transform: rotate(2deg);
    background: rgb(var(--v-theme-surface-light));
    box-shadow: 0 16px 32px rgba(0, 0, 0, .4);
  }

  .column__header { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; user-select: none; }
  .column__handle { display: flex; border-radius: 4px; cursor: grab; touch-action: none; }
  .column__handle:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); }

  .lane { position: relative; display: flex; flex: 1; }
  .cards { display: flex; flex-direction: column; gap: 8px; flex: 1; }
  .lane__empty {
    position: absolute;
    inset: 0 0 auto;
    display: grid;
    place-items: center;
    height: 80px;
    border: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 8px;
    font-size: .75rem;
    opacity: .6;
    pointer-events: none;
  }

  .card { cursor: grab; touch-action: none; user-select: none; border-radius: 4px; }
  .card:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  .card__meta { display: flex; align-items: center; padding: 0 12px 10px; }
  .card > .v-card { transition: transform .15s, box-shadow .15s; }
  .card--dragging { position: relative; z-index: 3; pointer-events: none; }
  .card--dragging > .v-card {
    transform: rotate(3deg) scale(1.03);
    background: rgb(var(--v-theme-surface-light));
    box-shadow: 0 12px 24px rgba(0, 0, 0, .35);
  }

  .board-wrap--moving .card:not(.card--dragging),
  .board-wrap--keyboard .card,
  .board-wrap--moving .column-wrap:not(.column-wrap--dragging) {
    transition: transform .2s cubic-bezier(.2, 0, 0, 1);
  }
  .board-wrap--settling .card,
  .board-wrap--settling .column-wrap { pointer-events: none; }

  .placeholder {
    position: absolute;
    inset-inline: 0;
    border: 2px dashed rgb(var(--v-theme-primary));
    border-radius: 8px;
    background: rgba(var(--v-theme-primary), .08);
    pointer-events: none;
  }
  .placeholder--column { top: 0; inset-inline: auto; }

  @media (forced-colors: active) {
    .placeholder { border-color: Highlight; }
  }

  @media (prefers-reduced-motion: reduce) {
    .column,
    .card > .v-card,
    .board-wrap--moving .card:not(.card--dragging),
    .board-wrap--keyboard .card,
    .board-wrap--moving .column-wrap:not(.column-wrap--dragging) { transition: none; }
    .card--dragging > .v-card,
    .column-wrap--dragging > .column { transform: none; }
  }
</style>
