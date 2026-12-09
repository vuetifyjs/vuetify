<template>
  <div class="d-flex justify-center">
    <v-video
      :start-at="10"
      class="align-self-center"
      image="https://cdn.vuetifyjs.com/docs/images/components/v-video/vt-sunflowers.jpg"
      max-width="450"
      src="https://cdn.vuetifyjs.com/docs/images/components/v-video/vt-sunflowers.mp4"
      eager
      muted
    >
      <template v-slot:prepend>
        <v-icon-btn icon="mdi-skip-next"></v-icon-btn>
      </template>
      <template v-slot:append>
        <v-icon-btn icon="mdi-closed-caption"></v-icon-btn>
        <v-icon-btn icon="mdi-cog"></v-icon-btn>
        <v-icon-btn class="hidden-xs" icon="mdi-picture-in-picture-bottom-right"></v-icon-btn>
        <v-icon-btn class="hidden-xs" icon="mdi-cast"></v-icon-btn>
      </template>
    </v-video>
  </div>
</template>
