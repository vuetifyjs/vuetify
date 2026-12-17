<template>
  <v-container class="overflow-hidden" fluid>
    <div class="d-flex flex-column flex-sm-row justify-center align-center">
      <v-btn-toggle
        v-model="fixed"
        density="comfortable"
        variant="outlined"
        divided
        mandatory
      >
        <v-btn :value="false" text="Adapt to width"></v-btn>
        <v-btn :value="true" text="Fixed"></v-btn>
      </v-btn-toggle>

      <v-expand-x-transition>
        <div v-if="fixed">
          <v-slider
            v-model="totalVisible"
            class="ms-4"
            label="Total visible"
            max="11"
            min="1"
            step="1"
            width="300"
            hide-details
            thumb-label
          ></v-slider>
        </div>
      </v-expand-x-transition>
    </div>

    <v-pagination
      v-model="page"
      :length="15"
      :total-visible="fixed ? totalVisible : undefined"
      class="mt-6"
    ></v-pagination>
  </v-container>
</template>

<script setup>
  import { ref } from 'vue'

  const page = ref(1)
  const fixed = ref(false)
  const totalVisible = ref(7)
</script>

<script>
  export default {
    data () {
      return {
        page: 1,
        fixed: false,
        totalVisible: 7,
      }
    },
  }
</script>

<example-meta lang="json">
  {
    "figma": "https://www.figma.com/design/5f4g4pbbBsk9TTWX4Xvlx1/PRO-v4---Official-Vuetify-4---UI-Kit---Snips?node-id=14071-131308"
  }
</example-meta>
