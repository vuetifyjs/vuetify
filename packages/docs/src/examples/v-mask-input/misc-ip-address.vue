<template>
  <v-container max-width="400">
    <v-mask-input
      v-model="address"
      :mask="ipAddressMask"
      label="IP address"
    ></v-mask-input>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const octet = { size: 3, max: 255, pad: false }
  const ipAddressMask = [octet, '.', octet, '.', octet, '.', octet]
  const address = shallowRef(null)
</script>
