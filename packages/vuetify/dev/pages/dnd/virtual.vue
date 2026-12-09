<template>
  <Shell title="VVirtualScroll sortable">
    <template #intro>10 000 rows. Hold near the top or bottom edge to auto-scroll; move out of the list or press Escape to cancel, the list scrolls back.</template>
    <v-card max-width="480">
      <v-virtual-scroll v-model:items="rows" height="400" item-height="48" item-key="id" sortable>
        <template #default="{ item }">
          <v-list-item :subtitle="`#${item.id}`" :title="item.title" />
        </template>
      </v-virtual-scroll>
    </v-card>
    <pre class="text-caption mt-2">first 8: {{ rows.slice(0, 8).map(r => r.id).join(', ') }}</pre>
  </Shell>
</template>

<script setup>
  import { shallowRef } from 'vue'
  import Shell from '../../dnd/Shell.vue'

  const rows = shallowRef(Array.from({ length: 10000 }, (_, i) => ({ id: i + 1, title: `Row ${i + 1}` })))
</script>
