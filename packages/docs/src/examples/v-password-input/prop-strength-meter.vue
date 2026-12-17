<template>
  <v-container max-width="500">
    <v-password-input
      v-model="password"
      hint="Use 12 or more characters"
      label="New password"
      strength-meter
    ></v-password-input>

    <div class="d-flex flex-wrap ga-2 mt-2">
      <v-chip
        v-for="sample in samples"
        :key="sample"
        :text="sample"
        size="small"
        @click="password = sample"
      ></v-chip>
    </div>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const password = shallowRef('')
  const samples = ['password', 'Tr0ub4dor&3', 'correct horse battery staple', 'k#9Vq!2mZr@7xLp$']
</script>

<script>
  export default {
    data: () => ({
      password: '',
      samples: ['password', 'Tr0ub4dor&3', 'correct horse battery staple', 'k#9Vq!2mZr@7xLp$'],
    }),
  }
</script>
