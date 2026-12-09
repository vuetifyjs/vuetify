<template>
  <v-app theme="dark">
    <v-navigation-drawer width="220">
      <v-list density="compact" nav>
        <template v-for="group in groups" :key="group.title">
          <v-list-subheader>{{ group.title }}</v-list-subheader>
          <v-list-item v-for="page in group.pages" :key="page.path" :title="page.title" :to="page.path" />
        </template>
      </v-list>
    </v-navigation-drawer>
    <v-main>
      <v-container max-width="900">
        <h1 class="text-h5 mb-1">{{ title }}</h1>
        <p class="text-body-2 text-medium-emphasis mb-6"><slot name="intro" /></p>
        <slot />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
  import { useRouter } from 'vue-router'

  defineProps({ title: String })

  const routes = useRouter().getRoutes().filter(r => r.meta.page && r.path.startsWith('/dnd/'))
  const groups = [
    { title: 'Vuetify', pages: routes.filter(r => !r.path.includes('/twin/')) },
    { title: 'vuedraggable twins', pages: routes.filter(r => r.path.includes('/twin/')) },
  ].map(group => ({
    title: group.title,
    pages: group.pages.map(r => ({ path: r.path, title: r.path.split('/').pop() })).sort((a, b) => a.title.localeCompare(b.title)),
  }))
</script>
