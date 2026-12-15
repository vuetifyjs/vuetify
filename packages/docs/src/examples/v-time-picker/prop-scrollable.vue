<template>
  <div class="d-flex flex-wrap align-center justify-center ga-8">
    <v-time-picker
      v-model="picker"
      scrollable="clock"
    ></v-time-picker>
    <v-time-picker
      v-model="picker"
      scrollable="controls"
      variant="input"
    ></v-time-picker>
  </div>
</template>

<script setup>
  import { ref } from 'vue'

  const picker = ref(null)
</script>

<script>
  export default {
    data () {
      return {
        picker: null,
      }
    },
  }
</script>

<example-meta lang="json">
  {
    "figma": "https://www.figma.com/design/5f4g4pbbBsk9TTWX4Xvlx1/PRO-v4---Official-Vuetify-4---UI-Kit---Snips?node-id=14752-321716"
  }
</example-meta>
