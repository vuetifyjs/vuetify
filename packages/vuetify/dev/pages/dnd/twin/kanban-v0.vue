<template>
  <Shell title="twin: v0 Kanban">
    <template #intro>
      The same board on <code>@vuetify/v0</code> Kanban, with the motion layer v0 leaves to userland: the card follows
      the pointer, the others slide aside around a placeholder, and the drop glides into place. Columns reorder by the
      header grip through the board's own drag context (arrow keys on the grip). Cards: Space picks up, arrows move,
      Space drops, Escape cancels.
    </template>

    <Kanban.Root label="Release board">
      <V0KanbanBoard v-model="columns" />
      <Kanban.Instructions class="d-sr-only" />
      <Kanban.LiveRegion class="d-sr-only" />
    </Kanban.Root>

    <pre class="text-caption mt-4">{{ columns.map(c => `${c.id}: ${c.cards.map(card => card.id).join(', ')}`).join('\n') }}</pre>
  </Shell>
</template>

<script setup>
  import { Kanban } from '@vuetify/v0'
  import { ref } from 'vue'
  import Shell from '../../../dnd/Shell.vue'
  import V0KanbanBoard from '../../../dnd/V0KanbanBoard.vue'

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
</script>
