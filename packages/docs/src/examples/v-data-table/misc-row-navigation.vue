<template>
  <v-data-table
    ref="table"
    v-model:page="page"
    v-model:sort-by="sortBy"
    :headers="headers"
    :items="desserts"
    :items-per-page="itemsPerPage"
    :search="search"
    item-value="name"
  >
    <template v-slot:top>
      <v-text-field
        v-model="search"
        class="pa-2"
        label="Search"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        hide-details
        single-line
      ></v-text-field>
    </template>

    <template v-slot:item.actions="{ item }">
      <v-btn
        size="small"
        text="Details"
        variant="tonal"
        @click="open(item)"
      ></v-btn>
    </template>
  </v-data-table>

  <v-dialog v-model="dialog" max-width="400">
    <v-card v-if="selected">
      <v-window :model-value="index" @update:model-value="select">
        <v-window-item v-for="item in rows" :key="item.name">
          <v-card-item :subtitle="`${item.calories} kcal per 100g`" :title="item.name">
            <template v-slot:prepend>
              <v-avatar
                :color="rating(item.calories)"
                :text="item.name[0]"
                size="48"
                variant="tonal"
              ></v-avatar>
            </template>
          </v-card-item>

          <v-card-text>
            <div v-for="nutrient in nutrients" :key="nutrient.value" class="mb-4">
              <div class="d-flex justify-space-between text-body-2 mb-1">
                <span>{{ nutrient.title }}</span>
                <span>{{ item[nutrient.value] }} g</span>
              </div>

              <v-progress-linear
                :color="nutrient.color"
                :max="nutrient.max"
                :model-value="item[nutrient.value]"
                height="8"
                rounded
              ></v-progress-linear>
            </div>
          </v-card-text>
        </v-window-item>
      </v-window>

      <v-card-actions>
        <v-btn :disabled="index <= 0" icon="mdi-chevron-left" @click="select(index - 1)"></v-btn>
        <v-spacer></v-spacer>
        <span class="text-body-2 text-medium-emphasis">{{ index + 1 }} / {{ rows.length }}</span>
        <v-spacer></v-spacer>
        <v-btn :disabled="index >= rows.length - 1" icon="mdi-chevron-right" @click="select(index + 1)"></v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed, shallowRef } from 'vue'

  const table = shallowRef()
  const dialog = shallowRef(false)
  const selected = shallowRef()
  const search = shallowRef('ea')
  const sortBy = shallowRef([{ key: 'calories', order: 'desc' }])
  const page = shallowRef(1)
  const itemsPerPage = 5

  const rows = computed(() => table.value?.sortedItems ?? [])
  const index = computed(() => rows.value.indexOf(selected.value))

  function open (item) {
    selected.value = item
    dialog.value = true
  }

  function select (next) {
    selected.value = rows.value[next]
    page.value = Math.floor(next / itemsPerPage) + 1
  }

  function rating (calories) {
    if (calories < 300) return 'success'
    if (calories < 400) return 'warning'
    return 'error'
  }

  const nutrients = [
    { title: 'Fat', value: 'fat', max: 30, color: 'orange' },
    { title: 'Carbs', value: 'carbs', max: 100, color: 'teal' },
  ]

  const headers = [
    { title: 'Dessert (100g serving)', value: 'name', sortable: true },
    { title: 'Calories', value: 'calories', sortable: true },
    { title: 'Fat (g)', value: 'fat', sortable: true },
    { title: 'Carbs (g)', value: 'carbs', sortable: true },
    { title: 'Actions', key: 'actions', align: 'end', sortable: false },
  ]

  const desserts = [
    { name: 'Frozen Yogurt', calories: 159, fat: 6, carbs: 24 },
    { name: 'Ice cream sandwich', calories: 237, fat: 9, carbs: 37 },
    { name: 'Eclair', calories: 262, fat: 16, carbs: 23 },
    { name: 'Cupcake', calories: 305, fat: 3.7, carbs: 67 },
    { name: 'Gingerbread', calories: 356, fat: 16, carbs: 49 },
    { name: 'Jelly bean', calories: 375, fat: 0, carbs: 94 },
    { name: 'Lollipop', calories: 392, fat: 0.2, carbs: 98 },
    { name: 'Honeycomb', calories: 408, fat: 3.2, carbs: 87 },
    { name: 'Donut', calories: 452, fat: 25, carbs: 51 },
    { name: 'KitKat', calories: 518, fat: 26, carbs: 65 },
  ]
</script>
