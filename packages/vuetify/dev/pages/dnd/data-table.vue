<template>
  <Shell title="VDataTable reorder-rows">
    <template #intro><code>v-model:items</code> + <code>reorder-rows</code>. Works with search and pagination; disabled
      while <code>sort-by</code> or <code>group-by</code> is set.</template>

    <div class="d-flex flex-column ga-8">
      <section>
        <code>reorder-rows="handle"</code>, <code>#item.handle="{ sortable }"</code>, search + 4 per page
        <div class="d-flex ga-4 align-center mt-2">
          <v-text-field v-model="search" density="compact" label="Search" max-width="240" hide-details />
          <v-btn
            :text="sortBy.length ? 'Clear sort' : 'Sort by name'"
            variant="tonal"
            @click="sortBy = sortBy.length ? [] : [{ key: 'name', order: 'asc' }]"
          />
        </div>
        <v-data-table
          v-model:items="plants"
          v-model:sort-by="sortBy"
          :headers="headers"
          :items-per-page="4"
          :search="search"
          class="mt-2"
          reorder-rows="handle"
          @move="onMove"
        >
          <template #item.handle="{ sortable }">
            <v-icon v-bind="sortable.handleProps" icon="mdi-drag" />
          </template>
        </v-data-table>
        <pre
          class="text-caption mt-2"
        >{{ plants.map(p => p.id).join(', ') }}{{ last ? ` · last move: ${last}` : '' }}</pre>
      </section>

      <section>
        whole row, <code>group="plants"</code> between two tables
        <div class="d-flex ga-4 mt-2">
          <v-data-table
            v-for="(table, i) in tables"
            :key="i"
            v-model:items="tables[i]"
            :headers="small"
            class="flex-1-1"
            drop-indicator="placeholder"
            group="plants"
            items-per-page="-1"
            border
            hide-default-footer
            reorder-rows
          />
        </div>
      </section>

      <section>
        multi-row drag: <code>show-select</code> + <code>v-model</code>, select a few rows, drag one of them by its handle
        <v-data-table
          v-model="selected"
          v-model:items="bulk"
          :headers="headers"
          class="mt-2"
          item-value="id"
          items-per-page="-1"
          reorder-rows="handle"
          hide-default-footer
          show-select
          @move="onMove"
        >
          <template #item.handle="{ sortable }">
            <v-icon v-bind="sortable.handleProps" icon="mdi-drag" />
          </template>
        </v-data-table>
        <pre class="text-caption mt-2">{{ bulk.map(p => p.id).join(', ') }} · selected {{ selected }}</pre>
      </section>
    </div>
  </Shell>
</template>

<script setup>
  import { ref, shallowRef } from 'vue'
  import Shell from '../../dnd/Shell.vue'
  import { plants as plantData } from '../../dnd/data'

  const headers = [
    { value: 'handle', title: '', sortable: false, width: 48 },
    { value: 'name', title: 'Plant' },
    { value: 'light', title: 'Light' },
    { value: 'height', title: 'Height', align: 'end' },
    { value: 'price', title: 'Price', align: 'end' },
  ]
  const small = [{ value: 'name', title: 'Plant' }, { value: 'price', title: 'Price', align: 'end' }]
  const plants = ref(plantData())
  const tables = ref([plantData().slice(0, 4), plantData().slice(4)])
  const bulk = ref(plantData())
  const selected = ref([])
  const search = shallowRef('')
  const sortBy = ref([])
  const last = shallowRef('')

  function onMove (move) {
    last.value = `${move.items[0].name} → after ${move.to.after?.name ?? '(start)'}`
  }
</script>
