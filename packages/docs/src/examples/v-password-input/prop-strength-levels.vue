<template>
  <v-container max-width="500">
    <v-password-input
      :strength-levels="levels"
      :strength-meter="score"
      label="New password"
      variant="outlined"
    ></v-password-input>
  </v-container>
</template>

<script setup>
  const levels = [
    { text: 'Too short', color: 'error' },
    { text: 'Okay', color: 'warning' },
    { text: 'Nice', color: 'success' },
  ]

  function score (value) {
    return value.length / 16
  }
</script>

<script>
  export default {
    data: () => ({
      levels: [
        { text: 'Too short', color: 'error' },
        { text: 'Okay', color: 'surface-variant' },
        { text: 'Great' },
      ],
    }),

    methods: {
      score (value) {
        return value.length / 16
      },
    },
  }
</script>
