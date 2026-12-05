<template>
  <v-container max-width="400">
    <v-mask-input
      v-model="taxId"
      :mask="value => value.length > 11 ? '##.###.###/####-##' : '###.###.###-##'"
      hint="CPF or CNPJ"
      label="Brazilian Tax ID"
      persistent-hint
    ></v-mask-input>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const taxId = shallowRef(null)
</script>
