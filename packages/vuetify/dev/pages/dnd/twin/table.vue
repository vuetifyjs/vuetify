<template>
  <Shell title="twin: data table rows">
    <template #intro>SortableJS on the VDataTable tbody. Sortable moves the DOM node, so <code>onEnd</code> has to put it back before splicing the array, or Vue and Sortable disagree.</template>
    <v-data-table ref="table" :headers="headers" :items="items" item-value="id" :items-per-page="-1" hide-default-footer>
      <template #item.handle>
        <v-icon class="handle" icon="mdi-drag" style="cursor: grab" />
      </template>
    </v-data-table>
    <pre class="mt-4 text-caption">{{ items.map(p => p.id).join(', ') }}</pre>
  </Shell>
</template>

<script setup>
  import { onMounted, ref, useTemplateRef } from 'vue'
  import Sortable from 'sortablejs'
  import Shell from '../../../dnd/Shell.vue'
  import { plants } from '../../../dnd/data'

  const headers = [
    { value: 'handle', title: '', sortable: false, width: 48 },
    { value: 'name', title: 'Plant' },
    { value: 'light', title: 'Light' },
    { value: 'height', title: 'Height', align: 'end' },
    { value: 'price', title: 'Price', align: 'end' },
  ]
  const items = ref(plants())
  const table = useTemplateRef('table')

  onMounted(() => {
    const tbody = table.value.$el.querySelector('tbody')
    Sortable.create(tbody, {
      handle: '.handle',
      onEnd ({ oldIndex, newIndex, item, from }) {
        from.removeChild(item)
        from.insertBefore(item, from.children[oldIndex] ?? null)
        const next = items.value.slice()
        next.splice(newIndex, 0, ...next.splice(oldIndex, 1))
        items.value = next
      },
    })
  })
</script>
