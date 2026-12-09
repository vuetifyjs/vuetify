<template>
  <Shell title="VList sortable">
    <template #intro><code>v-model:items</code> + <code>sortable</code>. Same <code>group</code> exchanges items, nested groups reparent.</template>

    <div class="d-flex flex-column ga-8">
      <section>
        <code>sortable group="tasks"</code>, whole row (long-press on touch)
        <div class="d-flex ga-4 mt-2">
          <v-list v-for="(list, i) in lists" :key="i" v-model:items="lists[i]" class="flex-1-1" group="tasks" item-title="title" item-value="id" border sortable rounded />
        </div>
        <pre class="text-caption mt-2">{{ lists.map(list => list.map(t => t.id).join(', ')) }}</pre>
      </section>

      <section>
        <code>sortable="handle"</code>, <code>#prepend="{ sortable }"</code>, multi-select drag (select a few, drag one)
        <v-list v-model:items="handled" v-model:selected="selected" class="mt-2" item-title="title" item-value="id" select-strategy="independent" border selectable sortable="handle">
          <template #prepend="{ sortable, isSelected, select }">
            <v-icon v-bind="sortable.handleProps" class="me-2" icon="mdi-drag" />
            <v-checkbox-btn :model-value="isSelected" density="compact" @update:model-value="select" />
          </template>
        </v-list>
        <pre class="text-caption mt-2">{{ handled.map(t => t.id).join(', ') }} · selected {{ selected }}</pre>
      </section>

      <section>
        <code>items with children</code> (VListGroup), <code>max-depth="3"</code>, <code>drop-indicator="placeholder"</code>; drag sideways to change depth
        <v-list v-model:items="outlineItems" v-model:opened="opened" class="mt-2" item-title="title" item-value="id" drop-indicator="placeholder" max-depth="3" border sortable />
      </section>

      <section>
        <code>:before-move</code> fake API (1s, fails 1 in 3)
        <v-list v-model:items="saved" class="mt-2" :before-move="save" item-title="title" item-value="id" border sortable>
          <template #append="{ sortable }">
            <v-progress-circular v-if="sortable.isPending" size="16" width="2" indeterminate />
          </template>
        </v-list>
        <v-snackbar v-model="failed" text="Save failed, order restored" timeout="2000" />
      </section>
    </div>
  </Shell>
</template>

<script setup>
  import { ref, shallowRef } from 'vue'
  import Shell from '../../dnd/Shell.vue'
  import { outline, tasks } from '../../dnd/data'

  const all = tasks(10)
  const lists = ref([all.slice(0, 5), all.slice(5)])
  const handled = ref(tasks(6))
  const selected = ref([])
  const outlineItems = ref(outline())
  const opened = ref([1, 4, 5])
  const saved = ref(tasks(5))
  const failed = shallowRef(false)
  let attempt = 0

  function save () {
    return new Promise(resolve => setTimeout(() => {
      const ok = ++attempt % 3 !== 0
      failed.value = !ok
      resolve(ok)
    }, 1000))
  }
</script>
