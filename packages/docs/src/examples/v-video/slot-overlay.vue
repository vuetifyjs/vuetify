<template>
  <div class="d-flex flex-wrap justify-center align-start ga-6">
    <v-video
      v-model:playing="playing"
      :src="videos[0].src"
      aspect-ratio="9 / 16"
      width="300"
      eager
      hide-controls
      hide-overlay
    >
      <template v-slot:overlay>
        <v-icon-btn
          v-model:active="liked"
          :aria-pressed="liked"
          active-color="#ff5252"
          active-icon="mdi-heart"
          aria-label="Like"
          base-variant="text"
          class="align-self-start me-auto glass"
          icon="mdi-heart-outline"
          variant="text"
        ></v-icon-btn>

        <v-icon-btn
          class="align-self-start ms-auto glass"
          icon="mdi-information-outline"
          variant="text"
          v-tooltip:start="'About this video'"
        ></v-icon-btn>

        <div class="align-self-end w-100 d-flex align-center ga-3 px-4 py-3 rounded-lg glass border">
          <div class="flex-grow-1">
            <div class="text-title-small">{{ videos[0].title }}</div>
            <div class="text-body-small text-medium-emphasis">{{ videos[0].author }}</div>
          </div>

          <v-icon-btn
            :icon="playing ? '$pause' : '$play'"
            color="white"
            icon-size="24"
            size="32"
            @click="playing = !playing"
          ></v-icon-btn>
        </div>
      </template>
    </v-video>

    <v-video
      :key="current.src"
      :image="current.image"
      :src="current.src"
      aspect-ratio="9 / 16"
      width="300"
      eager
    >
      <template v-slot:overlay="{ controlsVisible }">
        <div
          v-if="disclaimer"
          class="align-self-start d-flex align-center ga-2 ps-4 pe-2 py-1 rounded-pill text-body-small bg-black"
        >
          Viewer discretion advised.

          <v-icon-btn
            aria-label="Close"
            icon="$close"
            icon-size="16"
            size="24"
            variant="text"
            @click="disclaimer = false"
          ></v-icon-btn>
        </div>

        <v-slide-x-reverse-transition>
          <v-card
            v-show="controlsVisible"
            class="align-self-end ms-auto border"
            elevation="2"
            width="128"
            @click="index = (index + 1) % videos.length"
          >
            <v-img :src="next.image" aspect-ratio="16 / 9" cover></v-img>

            <div class="px-2 py-1">
              <div class="text-label-small text-uppercase">Next</div>
              <div class="text-body-small text-truncate">{{ next.title }}</div>
            </div>
          </v-card>
        </v-slide-x-reverse-transition>
      </template>
    </v-video>
  </div>
</template>

<script setup>
  import { computed, shallowRef } from 'vue'

  const cdn = 'https://cdn.vuetifyjs.com/docs/images/components/v-video'

  const videos = [
    { title: 'Sunflowers chill', author: 'Field Notes', src: `${cdn}/vt-sunflowers.mp4`, image: `${cdn}/vt-sunflowers.jpg` },
    { title: 'VueConf Toronto', author: 'Vuetify', src: `${cdn}/vt-video.mp4`, image: `${cdn}/vt-video-poster.jpg` },
  ]

  const playing = shallowRef(false)
  const liked = shallowRef(false)
  const disclaimer = shallowRef(true)
  const index = shallowRef(0)
  const current = computed(() => videos[index.value])
  const next = computed(() => videos[(index.value + 1) % videos.length])
</script>

<style scoped>
  .glass {
    background: rgba(0, 0, 0, .35);
    color: #fff;
    backdrop-filter: blur(12px);
  }
</style>
