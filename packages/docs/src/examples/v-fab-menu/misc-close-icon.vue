<template>
  <v-sheet class="position-relative" height="300">
    <v-fab
      :class="{ 'fab-open': open }"
      :color="open ? 'error' : 'primary'"
      icon="mdi-plus"
      size="large"
      absolute
    >
      <v-icon></v-icon>

      <v-fab-menu v-model="open" color="primary">
        <v-fab-menu-item prepend-icon="mdi-link" text="Copy link"></v-fab-menu-item>
        <v-fab-menu-item prepend-icon="mdi-email-outline" text="Email"></v-fab-menu-item>
        <v-fab-menu-item prepend-icon="mdi-message-outline" text="Message"></v-fab-menu-item>
      </v-fab-menu>
    </v-fab>
  </v-sheet>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const open = shallowRef(false)
</script>

<script>
  export default {
    data: () => ({
      open: false,
    }),
  }
</script>

<style scoped>
  .v-fab :deep(.v-btn--icon .v-icon) {
    transition: rotate .2s;
  }

  .fab-open :deep(.v-btn--icon .v-icon) {
    rotate: 45deg;
  }
</style>
