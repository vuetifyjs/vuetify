<template>
  <v-data-table
    v-model:column-widths="columnWidths"
    :headers="headers"
    :items="items"
    hide-default-footer
    resizable-columns
  ></v-data-table>
</template>

<script setup>
  import { ref } from 'vue'

  const columnWidths = ref({
    name: 240,
  })

  const headers = [
    { title: 'Dessert (100g serving)', key: 'name', minWidth: 120, maxWidth: 360 },
    { title: 'Calories', key: 'calories', align: 'end', minWidth: 80 },
    { title: 'Fat (g)', key: 'fat', align: 'end', minWidth: 80 },
    { title: 'Protein (g)', key: 'protein', align: 'end', resizable: false },
  ]

  const items = [
    { name: 'Frozen Yogurt', calories: 159, fat: 6.0, protein: 4.0 },
    { name: 'Ice cream sandwich', calories: 237, fat: 9.0, protein: 4.3 },
    { name: 'Eclair', calories: 262, fat: 16.0, protein: 6.0 },
    { name: 'Cupcake', calories: 305, fat: 3.7, protein: 4.3 },
  ]
</script>

<script>
  export default {
    data: () => ({
      columnWidths: {
        name: 240,
      },
      headers: [
        { title: 'Dessert (100g serving)', key: 'name', minWidth: 120, maxWidth: 360 },
        { title: 'Calories', key: 'calories', align: 'end', minWidth: 80 },
        { title: 'Fat (g)', key: 'fat', align: 'end', minWidth: 80 },
        { title: 'Protein (g)', key: 'protein', align: 'end', resizable: false },
      ],
      items: [
        { name: 'Frozen Yogurt', calories: 159, fat: 6.0, protein: 4.0 },
        { name: 'Ice cream sandwich', calories: 237, fat: 9.0, protein: 4.3 },
        { name: 'Eclair', calories: 262, fat: 16.0, protein: 6.0 },
        { name: 'Cupcake', calories: 305, fat: 3.7, protein: 4.3 },
      ],
    }),
  }
</script>
