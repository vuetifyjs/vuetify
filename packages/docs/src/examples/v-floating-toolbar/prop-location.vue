<template>
  <v-sheet class="position-relative" height="320" border rounded>
    <v-floating-toolbar location="bottom center" position="absolute">
      <v-btn aria-label="Reply" icon="mdi-reply"></v-btn>
      <v-btn aria-label="Share" icon="mdi-share-variant"></v-btn>
      <v-btn aria-label="Star" icon="mdi-star-outline"></v-btn>
      <v-btn aria-label="Delete" icon="mdi-delete-outline"></v-btn>
    </v-floating-toolbar>

    <v-floating-toolbar
      color="primary"
      direction="vertical"
      location="end center"
      position="absolute"
    >
      <v-btn aria-label="Search" icon="mdi-magnify"></v-btn>
      <v-btn aria-label="Filter" icon="mdi-filter-variant"></v-btn>
      <v-btn aria-label="Labels" icon="mdi-tag-outline"></v-btn>
    </v-floating-toolbar>
  </v-sheet>
</template>
