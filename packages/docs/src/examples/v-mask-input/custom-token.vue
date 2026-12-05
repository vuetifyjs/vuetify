<template>
  <v-container max-width="400">
    <v-mask-input
      v-model="model"
      :mask="{
        mask: 'HH:HH:HH:HH:HH:HH',
        tokens: {
          H: {
            pattern: /[0-9a-f]/i,
            convert: v => v.toUpperCase(),
          },
        },
      }"
      label="MAC Address"
      persistent-hint
    ></v-mask-input>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const model = shallowRef(null)
</script>

<script>
  export default {
    data: () => ({
      model: null,
    }),
  }
</script>
