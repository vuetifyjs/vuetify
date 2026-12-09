<template>
  <v-container max-width="500">
    <v-password-input
      v-model="password"
      :strength-levels="levels"
      label="New password"
      variant="outlined"
      strength-meter
    >
      <template v-slot:strength-meter="{ score, level }">
        <div class="d-flex align-center ga-3 w-100">
          <v-progress-linear
            :color="level?.color"
            :model-value="score * 100"
            aria-hidden="true"
            rounded
          ></v-progress-linear>

          <span class="text-no-wrap">{{ level?.text }}</span>
        </div>
      </template>
    </v-password-input>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const password = shallowRef('')
  const levels = [
    { text: 'Weak', color: 'error' },
    { text: 'Medium' },
    { text: 'Strong' },
  ]
</script>

<script>
  export default {
    data: () => ({
      password: '',
      levels: [
        { text: 'Weak', color: 'error' },
        { text: 'Medium' },
        { text: 'Strong' },
      ],
    }),
  }
</script>
