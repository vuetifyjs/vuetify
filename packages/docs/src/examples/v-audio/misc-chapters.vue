<template>
  <v-container class="d-flex flex-column ga-4" style="max-width: 600px;">
    <v-sheet class="pa-2" elevation="4" rounded="lg">
      <v-audio
        ref="audio"
        v-model:playing="playing"
        v-model:progress="progress"
        :chapters="track.chapters"
        :gap="16"
        :play-props="{ color: 'primary', size: 36, variant: 'flat' }"
        :src="track.src"
        actions="play progress time"
        progress-variant="pill"
      ></v-audio>
    </v-sheet>

    <v-sheet class="overflow-hidden" elevation="4" rounded="lg">
      <v-list :selected="[current]" color="primary" max-height="320" mandatory>
        <template v-for="(chapter, index) in track.chapters" :key="chapter.start">
          <v-divider v-if="index"></v-divider>
          <v-list-item
            :title="chapter.title"
            :value="index"
            @click="seek(chapter.start)"
          >
            <template v-slot:prepend>
              <span class="text-medium-emphasis me-4">{{ index + 1 }}</span>
            </template>
            <template v-slot:append>
              <span class="text-medium-emphasis">{{ format(chapter.start) }}</span>
            </template>
          </v-list-item>
        </template>
      </v-list>
    </v-sheet>
  </v-container>
</template>

<script setup>
  import { computed, shallowRef, useTemplateRef } from 'vue'

  const track = {
    artist: 'MemoryArcade',
    chapters: [
      { start: 0, title: 'Intro' },
      { start: 7, title: 'First theme' },
      { start: 27, title: 'Bridge' },
      { start: 63, title: 'Second theme 🔥' },
      { start: 85, title: 'Breakdown' },
      { start: 131, title: 'Build-up' },
      { start: 152, title: 'Reprise 🔥' },
      { start: 197, title: 'Outro' },
    ],
    duration: 206.52,
    origin: 'https://pixabay.com/music/rock-burning-skyline-480100/',
    src: 'https://cdn.vuetifyjs.com/docs/images/components/v-audio/04.mp3',
    title: 'Burning Skyline',
  }

  const audio = useTemplateRef('audio')
  const playing = shallowRef(false)
  const progress = shallowRef(0)

  const current = computed(() => {
    const seconds = progress.value / 100 * track.duration
    return track.chapters.findLastIndex(chapter => chapter.start <= seconds)
  })

  function seek (seconds) {
    audio.value.seek({ to: seconds })
    playing.value = true
  }

  function format (seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }
</script>
