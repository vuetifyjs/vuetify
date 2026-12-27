<template>
  <v-sheet class="position-relative overflow-hidden" height="400" border rounded>
    <v-list class="fill-height pb-16" lines="two" @scroll="onScroll">
      <v-list-item
        v-for="n in 30"
        :key="n"
        :title="`Message ${n}`"
        subtitle="Supporting line text"
      >
        <template v-slot:prepend>
          <v-avatar color="surface-variant"></v-avatar>
        </template>
      </v-list-item>
    </v-list>

    <v-floating-toolbar
      :collapsed="collapsed"
      location="bottom center"
      position="absolute"
      @focusin="collapsed = false"
    >
      <template v-slot:prepend>
        <v-btn aria-label="Search" icon="mdi-magnify"></v-btn>
        <v-btn aria-label="Filter" icon="mdi-filter-variant"></v-btn>
      </template>

      <v-btn
        :elevation="collapsed ? 3 : 0"
        :height="collapsed ? 56 : 48"
        aria-label="Compose"
        class="fab"
        color="primary"
        icon="mdi-pencil"
        variant="flat"
        width="56"
      ></v-btn>

      <template v-slot:append>
        <v-btn aria-label="Labels" icon="mdi-tag-outline"></v-btn>
        <v-btn aria-label="More" icon="mdi-dots-vertical"></v-btn>
      </template>
    </v-floating-toolbar>
  </v-sheet>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const collapsed = shallowRef(false)
  let anchor = 0

  function onScroll ({ target }) {
    const top = target.scrollTop
    anchor = collapsed.value ? Math.max(anchor, top) : Math.min(anchor, top)
    if (Math.abs(top - anchor) > 40) {
      collapsed.value = !collapsed.value
      anchor = top
    }
  }
</script>

<script>
  export default {
    data: () => ({
      collapsed: false,
      anchor: 0,
    }),
    methods: {
      onScroll ({ target }) {
        const top = target.scrollTop
        this.anchor = this.collapsed ? Math.max(this.anchor, top) : Math.min(this.anchor, top)
        if (Math.abs(top - this.anchor) > 40) {
          this.collapsed = !this.collapsed
          this.anchor = top
        }
      },
    },
  }
</script>

<style scoped>
  .fab {
    border-radius: 16px;
    transition-property: height, box-shadow;
  }
</style>
