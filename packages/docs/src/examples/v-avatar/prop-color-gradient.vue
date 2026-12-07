<template>
  <v-container class="d-flex flex-wrap align-center justify-center ga-3">
    <template v-for="(group, index) in groups" :key="index">
      <v-divider v-if="index" vertical></v-divider>
      <v-avatar
        v-for="color in group"
        :key="color"
        :color="color"
        size="50"
      ></v-avatar>
    </template>
  </v-container>
</template>

<script setup>
  const groups = [
    [
      'linear-gradient(135deg, #fca 50%, #21f 50%)',
      'linear-gradient(45deg, #fca 50%, #21f 50%)',
      'linear-gradient(90deg, #fca 50%, #21f 50%)',
    ],
    [
      'conic-gradient(#1976d2 0 120deg, #ec407a 0 240deg, #26a69a 0)',
      'conic-gradient(from -90deg, #6200ee 0 50%, #03dac6 0 75%, #fff 0)',
    ],
    [
      'linear-gradient(135deg, #667eea, #764ba2)',
      'linear-gradient(to top, #30cfd0, #330867)',
      'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)',
    ],
  ]
</script>
