<template>
  <Shell title="Kanban from VSortGroup">
    <template #intro>Columns are a horizontal <code>VSortGroup</code> (drag by the header grip); cards are one <code>VSortGroup</code> per column sharing <code>group="cards"</code>. WIP limit and locked column via <code>can-drop</code>. Compare with <router-link to="/dnd/twin/kanban-v0">v0 Kanban</router-link>.</template>

    <v-sort-group v-model="columns" class="board" item-value="id" orientation="horizontal" sortable="handle">
      <template #default="{ item: column, sortable }">
        <v-sheet class="column pa-2" border rounded="lg">
          <div class="d-flex align-center ga-1 mb-2">
            <v-icon v-bind="sortable.handleProps" icon="mdi-drag" size="small" />
            <span class="text-subtitle-2">{{ column.label }}</span>
            <v-spacer />
            <span v-if="column.limit" class="text-caption">{{ column.cards.length }} / {{ column.limit }}</span>
            <v-icon v-if="column.locked" icon="mdi-lock" size="x-small" />
          </div>
          <v-sort-group
            v-model="column.cards"
            :can-drop="move => canDrop(column, move)"
            class="cards ga-2"
            group="cards"
            item-value="id"
            :sortable="!column.locked"
          >
            <template #default="{ item }">
              <v-card :text="item.title" density="compact" variant="tonal" />
            </template>
          </v-sort-group>
        </v-sheet>
      </template>
    </v-sort-group>
  </Shell>
</template>

<script setup>
  import { ref } from 'vue'
  import Shell from '../../dnd/Shell.vue'

  let id = 0
  const card = title => ({ id: ++id, title })
  const columns = ref([
    { id: 'backlog', label: 'Backlog', cards: ['Audit routes', 'Update deps', 'Write tests'].map(card) },
    { id: 'doing', label: 'Doing', limit: 2, cards: [card('Fix login bug')] },
    { id: 'review', label: 'Review', cards: [] },
    { id: 'shipped', label: 'Shipped', locked: true, cards: [card('Release 1.2')] },
  ])

  function canDrop (column, move) {
    if (column.locked) return false
    const own = column.cards.some(c => move.items.includes(c))
    return !column.limit || own || column.cards.length + move.items.length <= column.limit
  }
</script>

<style scoped>
  .board { gap: 12px; align-items: flex-start; }
  .column { width: 200px; }
  .cards { min-height: 96px; }
</style>
