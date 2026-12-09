<template>
  <Shell title="VTreeview sortable">
    <template #intro>Middle of a folder row drops into it, edges drop between. Drag sideways to change depth. Hovering a closed folder opens it.</template>

    <div class="d-flex flex-column ga-8">
      <section>
        <code>max-depth="3"</code>, <code>open-all</code>, <code>drop-indicator="placeholder"</code>
        <v-treeview v-model:items="docs" class="mt-2" drop-indicator="placeholder" item-title="title" item-value="id" max-depth="3" border open-all sortable />
      </section>

      <section>
        two trees, <code>group="files"</code>; only folders accept drops into them
        <div class="d-flex ga-4 mt-2">
          <v-treeview v-for="(tree, i) in trees" :key="i" v-model:items="trees[i]" class="flex-1-1" group="files" item-title="title" item-value="id" border sortable>
            <template #prepend="{ item }">
              <v-icon :icon="item.children ? 'mdi-folder' : 'mdi-file-outline'" />
            </template>
          </v-treeview>
        </div>
      </section>

      <section>
        file tree: <code>drop-position="into"</code> (app sorts by name), ctrl/⌘+click to activate several, <code>sortable="handle"</code>
        <v-treeview
          v-model:items="files"
          v-model:activated="activated"
          :active-strategy="multiActive"
          class="mt-2"
          drop-position="into"
          item-title="title"
          item-value="id"
          activatable
          border
          open-all
          sortable="handle"
          @move="sortByName"
        >
          <template #prepend="{ item, sortable }">
            <v-icon v-bind="sortable.handleProps" icon="mdi-drag" size="small" />
            <v-icon :icon="item.children ? 'mdi-folder' : 'mdi-file-outline'" class="ms-1" />
          </template>
        </v-treeview>
        <pre class="text-caption mt-2">activated: {{ activated }}</pre>
      </section>
    </div>
  </Shell>
</template>

<script setup>
  import { nextTick, ref } from 'vue'
  import Shell from '../../dnd/Shell.vue'
  import { files as fileTree, outline } from '../../dnd/data'

  const docs = ref(outline())
  const trees = ref([
    fileTree(),
    [{ id: 'other', title: 'other', children: [{ id: 'notes', title: 'notes.md' }] }, { id: 'todo', title: 'TODO.txt' }],
  ])
  const files = ref(sorted(fileTree()))
  const activated = ref([])
  const multiActive = {
    activate: ({ id, value, activated, event }) => {
      if (!(event?.ctrlKey || event?.metaKey)) return new Set([id])
      value ? activated.add(id) : activated.delete(id)
      return activated
    },
    in: v => new Set(v ?? []),
    out: v => [...v],
  }

  function sorted (items) {
    return items
      .map(item => item.children ? { ...item, children: sorted(item.children) } : item)
      .sort((a, b) => (!!b.children - !!a.children) || a.title.localeCompare(b.title))
  }

  function sortByName () {
    nextTick(() => files.value = sorted(files.value))
  }
</script>
