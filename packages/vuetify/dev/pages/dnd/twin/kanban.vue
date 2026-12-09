<template>
  <Shell title="twin: vuedraggable Kanban">
    <template #intro>
      The <router-link to="/dnd/kanban">VSortGroup board</router-link> rebuilt the way people usually do it with
      vuedraggable: columns reorder by the header grip, cards move between columns with a dashed placeholder,
      a tilted floating card and animated reflow. WIP limit and locked column via <code>group.put</code>.
      No keyboard support.
    </template>

    <draggable
      v-model="columns"
      :animation="animation"
      class="board"
      ghost-class="column--ghost"
      group="columns"
      handle=".column__handle"
      item-key="id"
    >
      <template #item="{ element: column }">
        <v-sheet
          :class="['column', {
            'column--accepts': dragging && accepts(column),
            'column--rejects': dragging && !accepts(column) && !column.cards.includes(dragging),
          }]"
          rounded="lg"
          border
        >
          <div class="column__header">
            <v-icon class="column__handle" icon="mdi-drag" size="small" />
            <span class="text-subtitle-2">{{ column.label }}</span>
            <v-chip :color="full(column) ? 'warning' : undefined" class="ms-2" size="x-small" label>
              {{ column.limit ? `${column.cards.length} / ${column.limit}` : column.cards.length }}
            </v-chip>
            <v-spacer />
            <v-icon v-if="column.locked" icon="mdi-lock" size="x-small" />
          </div>

          <draggable
            v-model="column.cards"
            :animation="animation"
            :disabled="column.locked"
            :force-fallback="true"
            :group="{ name: 'cards', pull: !column.locked, put: () => accepts(column) }"
            class="cards"
            drag-class="card--drag"
            draggable=".card"
            ghost-class="card--ghost"
            item-key="id"
            @end="dragging = null"
            @start="dragging = column.cards[$event.oldIndex]"
          >
            <template #item="{ element: card }">
              <div :class="['card', { 'card--locked': column.locked }]">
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
              </div>
            </template>
            <template #footer>
              <div v-if="!column.cards.length" class="cards__empty">
                {{ column.locked ? 'Locked' : 'Drop cards here' }}
              </div>
            </template>
          </draggable>
        </v-sheet>
      </template>
    </draggable>

    <pre class="text-caption mt-4">{{ columns.map(c => `${c.id}: ${c.cards.map(card => card.id).join(', ')}`).join('\n') }}</pre>
  </Shell>
</template>

<script setup>
  import { onScopeDispose, ref, shallowRef, watch } from 'vue'
  import draggable from 'vuedraggable'
  import Shell from '../../../dnd/Shell.vue'

  const tags = { bug: 'error', feature: 'primary', chore: 'secondary' }
  const people = { AK: 'teal', JS: 'deep-purple', MR: 'orange' }

  let id = 0
  const task = (title, tag, owner) => ({ id: ++id, title, tag, owner })
  const columns = ref([
    {
      id: 'backlog',
      label: 'Backlog',
      cards: [task('Audit routes', 'chore', 'AK'), task('Update deps', 'chore', 'JS'), task('Write tests', 'feature', 'MR')],
    },
    { id: 'doing', label: 'Doing', limit: 2, cards: [task('Fix login bug', 'bug', 'JS')] },
    { id: 'review', label: 'Review', cards: [] },
    { id: 'shipped', label: 'Shipped', locked: true, cards: [task('Release 1.2', 'feature', 'AK')] },
  ])

  const dragging = shallowRef(null)
  // fallback mode follows the pointer with mousemove, which keeps extending any text selection
  watch(dragging, card => document.body.style.userSelect = card ? 'none' : '')
  onScopeDispose(() => document.body.style.userSelect = '')
  const animation = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200

  function full (column) {
    return !!column.limit && column.cards.length >= column.limit
  }

  function accepts (column) {
    return !column.locked && !full(column)
  }
</script>

<style scoped>
  .board { display: flex; gap: 12px; align-items: flex-start; overflow-x: auto; padding-bottom: 8px; }

  .column {
    width: 220px;
    flex: none;
    padding: 8px;
    transition: box-shadow .2s, opacity .2s;
  }
  .column--accepts { box-shadow: inset 0 0 0 2px rgba(var(--v-theme-primary), .5); }
  .column--rejects { opacity: .5; }
  .column--ghost { opacity: .3; }

  .column__header { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; user-select: none; }
  .column__handle { cursor: grab; }

  .cards { position: relative; display: flex; flex-direction: column; gap: 8px; min-height: 96px; }
  /* out of flow: Sortable appends the placeholder after it, and the column must not resize */
  .cards__empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 8px;
    font-size: .75rem;
    opacity: .6;
    pointer-events: none;
    transition: opacity .15s;
  }
  .cards:has(.card--ghost) .cards__empty { opacity: 0; }

  .card { cursor: grab; border-radius: 4px; user-select: none; }
  .card--locked { cursor: default; }
  .card__meta { display: flex; align-items: center; padding: 0 12px 10px; }

  .card--ghost {
    border: 2px dashed rgb(var(--v-theme-primary));
    background: rgba(var(--v-theme-primary), .08);
    /* Sortable animates every list child inline, the placeholder included */
    transform: none !important;
    transition: none !important;
  }
  .card--ghost > * { visibility: hidden; }

  .card--drag { opacity: 1 !important; cursor: grabbing; }
  .card--drag > .v-card {
    transform: rotate(3deg);
    background: rgb(var(--v-theme-surface-light));
    box-shadow: 0 12px 24px rgba(0, 0, 0, .35);
  }

  @media (prefers-reduced-motion: reduce) {
    .column, .cards__empty { transition: none; }
    .card--drag > .v-card { transform: none; }
  }
</style>
