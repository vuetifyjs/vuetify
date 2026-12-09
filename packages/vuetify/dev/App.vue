<template>
  <router-view v-if="route.meta.page" />
  <Playground v-else />
</template>

<script setup>
  import { defineAsyncComponent } from 'vue'
  import { useRoute } from 'vue-router'

  const Playground = defineAsyncComponent(() => import('./Playground.vue'))
  const route = useRoute()
</script>
