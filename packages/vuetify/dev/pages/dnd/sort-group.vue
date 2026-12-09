<template>
  <Shell title="VSortGroup">
    <template #intro>Labs component for layouts that aren't a VList. Same <code>group</code> exchanges items.</template>

    <div class="d-flex flex-column ga-8">
      <section>
        <code>group="tasks"</code>, whole card drags
        <div class="d-flex ga-4 mt-2">
          <v-sheet v-for="(list, i) in lists" :key="i" class="flex-1-1 pa-2" border rounded>
            <v-sort-group v-model="lists[i]" class="ga-2" group="tasks" item-value="id" style="min-height: 48px">
              <template #default="{ item }">
                <v-card :title="item.title" density="compact" variant="tonal" />
              </template>
            </v-sort-group>
          </v-sheet>
        </div>
        <pre class="text-caption mt-2">{{ lists.map(list => list.map(t => t.id).join(', ')) }}</pre>
      </section>

      <section>
        <code>sortable="handle"</code> + slot actions
        <v-sort-group v-model="handled" class="mt-2" item-value="id" sortable="handle">
          <template #default="{ item, sortable }">
            <v-list-item :title="item.title" border>
              <template #prepend>
                <v-icon v-bind="sortable.handleProps" icon="mdi-drag" />
              </template>
              <template #append>
                <v-btn density="comfortable" icon="mdi-arrow-up" variant="text" @click="sortable.moveUp" />
                <v-btn density="comfortable" icon="mdi-arrow-down" variant="text" @click="sortable.moveDown" />
              </template>
            </v-list-item>
          </template>
        </v-sort-group>
      </section>

      <section>
        <code>orientation="grid"</code>, <code>drop-indicator="placeholder"</code>
        <v-sort-group v-model="tiles" class="mt-2" drop-indicator="placeholder" orientation="grid" style="--v-sort-group-min-width: 120px">
          <template #default="{ item }">
            <v-sheet class="d-flex align-center justify-center text-h5" :color="item.color" height="96" rounded>{{ item.value }}</v-sheet>
          </template>
        </v-sort-group>
      </section>

      <section>
        <code>orientation="horizontal"</code>, <code>drop-indicator="placeholder"</code>
        <v-sort-group v-model="chips" class="ga-2 mt-2" drop-indicator="placeholder" orientation="horizontal">
          <template #default="{ item }">
            <v-chip :text="item" />
          </template>
        </v-sort-group>
      </section>

      <section>
        <code>:before-move</code> confirm dialog, item stays pending at its target
        <v-sort-group v-model="confirmed" class="mt-2 ga-1" :before-move="confirm" item-value="id">
          <template #default="{ item, sortable }">
            <v-list-item :title="item.title" :subtitle="sortable.isPending ? 'waiting for confirmation…' : undefined" border />
          </template>
        </v-sort-group>
      </section>
    </div>

    <v-dialog v-model="dialog.open" max-width="360" persistent>
      <v-card title="Move item?" :text="dialog.text">
        <template #actions>
          <v-btn text="Cancel" @click="dialog.resolve(false)" />
          <v-btn text="Move" @click="dialog.resolve(true)" />
        </template>
      </v-card>
    </v-dialog>
  </Shell>
</template>

<script setup>
  import { reactive, ref } from 'vue'
  import Shell from '../../dnd/Shell.vue'
  import { tasks } from '../../dnd/data'

  const all = tasks(10)
  const lists = ref([all.slice(0, 5), all.slice(5)])
  const handled = ref(tasks(5))
  const colors = ['red', 'pink', 'purple', 'indigo', 'blue', 'cyan', 'teal', 'green', 'amber', 'orange']
  const tiles = ref(colors.map((color, i) => ({ value: i + 1, color: `${color}-darken-2` })))
  const chips = ref(['Vue', 'Vuetify', 'Vite', 'Pinia', 'Nuxt', 'Vitest'])
  const confirmed = ref(tasks(5))

  const dialog = reactive({ open: false, text: '', resolve: () => {} })
  function confirm (move) {
    const neighbour = move.to.after ? `after “${move.to.after.title}”` : move.to.before ? `before “${move.to.before.title}”` : 'here'
    dialog.text = `Move “${move.items[0].title}” ${neighbour}?`
    dialog.open = true
    return new Promise(resolve => {
      dialog.resolve = value => {
        dialog.open = false
        resolve(value)
      }
    })
  }
</script>
