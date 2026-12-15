<template>
  <v-container max-width="500">
    <v-password-input
      v-model:masked="masked"
      label="Password"
      model-value="hunter2"
      variant="outlined"
      hide-details
      hide-toggle
    ></v-password-input>

    <v-checkbox
      :model-value="!masked"
      label="Show password"
      hide-details
      @update:model-value="masked = !$event"
    ></v-checkbox>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const masked = shallowRef(true)
</script>

<script>
  export default {
    data: () => ({
      masked: true,
    }),
  }
</script>
