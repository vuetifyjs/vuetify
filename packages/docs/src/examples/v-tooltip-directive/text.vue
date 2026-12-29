<template>
  <div class="d-flex flex-wrap justify-center ga-4 py-8">
    <v-btn v-tooltip="true">
      From activator
    </v-btn>

    <v-btn v-tooltip="'Custom text'">
      From value
    </v-btn>

    <v-btn v-tooltip="{ text: 'Custom text' }">
      From props
    </v-btn>
  </div>
</template>
