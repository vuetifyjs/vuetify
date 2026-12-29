<template>
  <v-data-table :headers="headers" :items="desserts">
    <template v-slot:item.name="{ item }">
      <v-menu
        :close-on-content-click="false"
        :offset="[36, 4]"
        location="top start"
        origin="overlap"
      >
        <template v-slot:activator="{ props }">
          <div class="editable" v-bind="props">{{ item.name }}</div>
        </template>

        <template v-slot:default="{ isActive }">
          <v-card min-width="280" border>
            <v-confirm-edit
              :model-value="item.name"
              hide-actions
              @cancel="isActive.value = false; notify('Canceled')"
              @save="isActive.value = false; notify('Saved')"
              @update:model-value="v => item.name = v?.trim() || '[Untitled]'"
            >
              <template v-slot:default="{ model, save, cancel }">
                <v-card-text>
                  <v-text-field
                    v-model="model.value"
                    :rules="[max25]"
                    counter="25"
                    label="Edit"
                    autofocus
                    @keydown.enter="max25(model.value) === true && save()"
                    @keydown.esc="cancel"
                  ></v-text-field>
                </v-card-text>
              </template>
            </v-confirm-edit>
          </v-card>
        </template>
      </v-menu>
    </template>

    <template v-slot:item.iron="{ item }">
      <v-menu
        :close-on-content-click="false"
        :offset="[66, 4]"
        location="top start"
        origin="overlap"
        persistent
      >
        <template v-slot:activator="{ props }">
          <div class="editable" v-bind="props">{{ item.iron }}</div>
        </template>

        <template v-slot:default="{ isActive }">
          <v-card min-width="280" title="Update Iron" border>
            <v-confirm-edit
              :disabled="false"
              :model-value="item.iron"
              @cancel="isActive.value = false; notify('Canceled')"
              @save="isActive.value = false; notify('Saved')"
              @update:model-value="v => item.iron = v ?? 0"
            >
              <template v-slot:default="{ model, save, cancel, actions }">
                <v-card-text>
                  <v-number-input
                    v-model="model.value"
                    control-variant="stacked"
                    max="100"
                    min="0"
                    suffix="%"
                    autofocus
                    hide-details
                    @keydown.enter="save"
                    @keydown.esc="cancel"
                  ></v-number-input>
                </v-card-text>

                <v-card-actions>
                  <v-spacer></v-spacer>
                  <component :is="actions"></component>
                </v-card-actions>
              </template>
            </v-confirm-edit>
          </v-card>
        </template>
      </v-menu>
    </template>
  </v-data-table>

  <v-snackbar v-model="snack.show" :text="snack.text" timeout="2000"></v-snackbar>
</template>

<script setup>
  import { reactive, ref } from 'vue'

  const headers = [
    { title: 'Dessert (100g serving)', value: 'name' },
    { title: 'Calories', value: 'calories' },
    { title: 'Fat (g)', value: 'fat' },
    { title: 'Carbs (g)', value: 'carbs' },
    { title: 'Protein (g)', value: 'protein' },
    { title: 'Iron (%)', value: 'iron' },
  ]

  const desserts = ref([
    { name: 'Frozen Yogurt', calories: 159, fat: 6, carbs: 24, protein: 4, iron: '1' },
    { name: 'Ice cream sandwich', calories: 237, fat: 9, carbs: 37, protein: 4.3, iron: '1' },
    { name: 'Cupcake', calories: 305, fat: 3.7, carbs: 67, protein: 4.3, iron: '8' },
    { name: 'Gingerbread', calories: 356, fat: 16, carbs: 49, protein: 3.9, iron: '16' },
    { name: 'KitKat', calories: 518, fat: 26, carbs: 65, protein: 7, iron: '6' },
  ])

  const snack = reactive({ show: false, text: '' })

  function notify (text) {
    snack.text = text
    snack.show = true
  }

  const max25 = v => v.length <= 25 || 'Input too long!'
</script>

<style scoped>
  .editable {
    cursor: pointer;
  }

  .editable:hover {
    text-decoration: underline dashed;
    text-underline-offset: 4px;
  }

  :deep(td:has(> .editable[aria-expanded="true"])) {
    background: rgba(var(--v-theme-primary), .12);
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: -2px;
  }
</style>
