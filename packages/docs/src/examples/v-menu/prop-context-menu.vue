<template>
  <v-card
    class="mx-auto"
    height="200"
    image="https://cdn.vuetifyjs.com/images/cards/forest-art.jpg"
    max-width="400"
  >
    <div class="text-title-small text-white pa-4">Right-click anywhere</div>

    <v-menu activator="parent" context-menu>
      <v-list
        class="pa-1"
        density="compact"
        prepend-gap="12"
      >
        <v-list-item
          v-for="item in items"
          :key="item.title"
          :prepend-icon="item.icon"
          :title="item.title"
          class="pl-2 pr-6"
          @click=""
        ></v-list-item>
      </v-list>
    </v-menu>
  </v-card>
</template>

<script setup>
  const items = [
    { title: 'Open in new tab', icon: 'mdi-open-in-new' },
    { title: 'Copy image link', icon: 'mdi-link' },
    { title: 'Save image', icon: 'mdi-download' },
  ]
</script>

<script>
  export default {
    data: () => ({
      items: [
        { title: 'Open in new tab', icon: 'mdi-open-in-new' },
        { title: 'Copy image link', icon: 'mdi-link' },
        { title: 'Save image', icon: 'mdi-download' },
      ],
    }),
  }
</script>
