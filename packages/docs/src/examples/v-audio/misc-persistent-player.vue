<template>
  <v-layout class="border rounded-lg" style="height: 660px;">
    <v-main scrollable>
      <v-container class="d-flex flex-column ga-6 h-100">
        <div>
          <div class="d-flex justify-end ga-2 mb-2">
            <v-icon-btn
              :disabled="!slides?.hasPrev"
              aria-label="Previous playlists"
              icon="mdi-chevron-left"
              variant="outlined"
              @click="slides.slide('prev')"
            ></v-icon-btn>
            <v-icon-btn
              :disabled="!slides?.hasNext"
              aria-label="Next playlists"
              icon="mdi-chevron-right"
              variant="outlined"
              @click="slides.slide('next')"
            ></v-icon-btn>
          </div>

          <v-slide-group
            ref="slides"
            v-model="selected"
            show-arrows="never"
            mandatory
          >
            <v-slide-group-item
              v-for="(playlist, index) in playlists"
              :key="playlist.title"
              v-slot="{ isSelected, toggle }"
              :value="index"
            >
              <v-card
                :style="{
                  background: playlist.cover,
                  color: '#fff',
                  outline: isSelected ? '2px solid rgb(var(--v-theme-on-surface))' : undefined,
                  outlineOffset: '2px',
                }"
                class="ma-2 pa-3 d-flex align-end"
                height="150"
                rounded="lg"
                width="150"
                @click="toggle"
              >
                <div class="text-title-medium font-weight-bold">{{ playlist.title }}</div>
              </v-card>
            </v-slide-group-item>
          </v-slide-group>
        </div>

        <div :key="selected" class="d-flex flex-column" style="min-height: 0">
          <div class="text-headline-small font-weight-bold mb-4 pl-3">{{ playlists[selected].title }}</div>

          <div class="overflow-y-auto">
            <v-slide-y-transition appear group>
              <v-card
                v-for="(track, index) in playlists[selected].tracks"
                :key="track.src"
                :class="{ 'text-primary': track === current }"
                :style="{ transitionDelay: `calc(${index} * 50ms)` }"
                class="d-flex align-center ga-4 px-4 py-2"
                rounded="lg"
                variant="text"
                @click="play(track, playlists[selected].tracks)"
                @mouseenter="hovered = track"
                @mouseleave="hovered = null"
              >
                <div class="d-flex justify-center flex-shrink-0 text-medium-emphasis" style="width: 32px">
                  <v-audio-waveform
                    v-if="track === current && playing"
                    :max="1"
                    :model-value="1"
                    :normalize="false"
                    :peaks="levels"
                    :tooltip="false"
                    bar-gap="2"
                    bar-width="3"
                    bars="4"
                    color="primary"
                    height="16"
                    max-width="18"
                    readonly
                  ></v-audio-waveform>
                  <v-icon v-else-if="hovered === track" icon="$play"></v-icon>
                  <span v-else :class="{ 'text-primary': track === current }">{{ index + 1 }}</span>
                </div>

                <v-avatar :style="{ background: track.cover }" size="40" rounded></v-avatar>

                <div class="flex-grow-1 text-truncate">
                  <div class="text-truncate">{{ track.title }}</div>
                  <div class="text-body-small text-medium-emphasis text-truncate">{{ track.artist }}</div>
                </div>

                <div class="flex-shrink-0 text-body-small text-medium-emphasis">{{ format(track.duration) }}</div>
              </v-card>
            </v-slide-y-transition>
          </div>
        </div>
      </v-container>
    </v-main>

    <v-footer class="pa-2 bg-transparent" height="112" app>
      <v-sheet :class="['player', { 'player--compact': xs }]" class="w-100 fill-height px-4" elevation="2" rounded="lg">
        <div class="d-flex align-center ga-3 overflow-hidden">
          <v-avatar :style="{ background: current.cover }" size="56" rounded></v-avatar>
          <div v-if="!xs" class="text-truncate">
            <div class="text-body-medium text-truncate">{{ current.title }}</div>
            <div class="text-body-small text-medium-emphasis text-truncate">{{ current.artist }}</div>
          </div>
        </div>

        <v-audio
          v-model:playing="playing"
          v-model:volume="volume"
          :actions="xs ? 'prev play next' : 'shuffle prev play next repeat'"
          :autoplay="playing"
          :loop="repeat"
          :play-props="{ color: 'surface-variant', size: 36, variant: 'flat', class: 'mx-2' }"
          :src="current.src"
          progress-variant="pill"
          hide-time
          @ended="skip(1)"
        >
          <template v-slot:progress="{ props, currentTime }">
            <div class="d-flex align-center ga-2 w-100 text-body-small text-medium-emphasis mt-1 mb-n1">
              <span>{{ currentTime.elapsed }}</span>
              <v-media-progress-bar v-bind="props" :thumb="false" class="mx-2"></v-media-progress-bar>
              <span>{{ currentTime.total }}</span>
            </div>
          </template>

          <template v-slot:action.shuffle>
            <v-icon-btn
              :color="shuffle ? 'primary' : undefined"
              aria-label="Shuffle"
              icon="mdi-shuffle-variant"
              icon-size="20"
              @click="shuffle = !shuffle"
            ></v-icon-btn>
          </template>

          <template v-slot:action.prev>
            <v-icon-btn aria-label="Previous" icon="mdi-skip-previous" @click="skip(-1)"></v-icon-btn>
          </template>

          <template v-slot:action.next>
            <v-icon-btn aria-label="Next" icon="mdi-skip-next" @click="skip(1)"></v-icon-btn>
          </template>

          <template v-slot:action.repeat>
            <v-icon-btn
              :color="repeat ? 'primary' : undefined"
              aria-label="Repeat"
              icon="mdi-repeat"
              icon-size="20"
              @click="repeat = !repeat"
            ></v-icon-btn>
          </template>
        </v-audio>

        <div v-if="xs" class="d-flex align-center justify-end">
          <v-icon-btn aria-label="More actions" icon="mdi-dots-vertical">
            <v-icon></v-icon>
            <v-menu v-slot="{ isActive }" :close-on-content-click="false" activator="parent" location="top end">
              <v-list class="pa-1" density="compact" prepend-gap="20">
                <v-list-item class="pl-2 pe-0">
                  <v-media-volume v-model="volume" inline></v-media-volume>
                </v-list-item>
                <v-list-item
                  :active="shuffle"
                  color="primary"
                  prepend-icon="mdi-shuffle-variant"
                  title="Shuffle"
                  @click="shuffle = !shuffle"
                ></v-list-item>
                <v-list-item
                  :active="repeat"
                  color="primary"
                  prepend-icon="mdi-repeat"
                  title="Repeat"
                  @click="repeat = !repeat"
                ></v-list-item>
                <v-list-item prepend-icon="mdi-picture-in-picture-bottom-right" title="Open mini-player" @click="isActive.value = false"></v-list-item>
                <v-list-item prepend-icon="mdi-fullscreen" title="Fullscreen" @click="isActive.value = false"></v-list-item>
              </v-list>
            </v-menu>
          </v-icon-btn>
        </div>

        <div v-else class="d-flex align-center justify-end ga-1">
          <v-media-volume v-model="volume"></v-media-volume>
          <v-icon-btn aria-label="Open mini-player" icon="mdi-picture-in-picture-bottom-right" icon-size="20"></v-icon-btn>
          <v-icon-btn aria-label="Fullscreen" icon="mdi-fullscreen" icon-size="20"></v-icon-btn>
        </div>
      </v-sheet>
    </v-footer>
  </v-layout>
</template>

<script setup>
  import { onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'
  import { useDisplay, useHotkey } from 'vuetify'

  const cdn = 'https://cdn.vuetifyjs.com/docs/images/components/v-audio'

  const tracks = [
    {
      artist: 'MemoryArcade',
      cover: 'linear-gradient(135deg, #ff5722, #ffc107)',
      duration: 206.52,
      origin: 'https://pixabay.com/music/rock-burning-skyline-480100/',
      src: `${cdn}/04.mp3`,
      title: 'Burning Skyline',
    },
    {
      artist: 'Evgeny_Bardyuzha',
      cover: 'linear-gradient(135deg, #673ab7, #00e676)',
      duration: 145.63,
      origin: 'https://pixabay.com/music/beats-atmospheric-phonk-synthwave-password-infinity-123276/',
      src: `${cdn}/02.mp3`,
      title: 'Atmospheric Phonk Synthwave',
    },
    {
      artist: 'Bransboynd',
      cover: 'linear-gradient(135deg, #e91e63, #00bcd4)',
      duration: 133.41,
      origin: 'https://pixabay.com/music/beats-mysterious-future-trap-412274/',
      src: `${cdn}/03.mp3`,
      title: 'Mysterious Future Trap',
    },
    {
      artist: 'HumanStudioED',
      cover: 'linear-gradient(135deg, #f50057, #651fff)',
      duration: 126.07,
      origin: 'https://pixabay.com/music/phonk-no-copyright-cyberpunk-525041/',
      src: `${cdn}/05.mp3`,
      title: 'No Copyright Cyberpunk',
    },
    {
      artist: 'Bransboynd',
      cover: 'linear-gradient(135deg, #1de9b6, #2979ff)',
      duration: 118.75,
      origin: 'https://pixabay.com/music/ambient-cinematic-documentary-background-599280/',
      src: `${cdn}/06.mp3`,
      title: 'Cinematic Documentary Background',
    },
  ]

  const [skyline, synthwave, trap, cyberpunk, cinematic] = tracks

  const playlists = [
    { title: 'Daily Mix 1', cover: 'linear-gradient(160deg, #ff6f00, #c51162)', tracks: [skyline, synthwave, trap, cyberpunk] },
    { title: 'Deep Focus', cover: 'linear-gradient(160deg, #1a237e, #00838f)', tracks: [cinematic, synthwave] },
    { title: 'Sunday Chill', cover: 'linear-gradient(160deg, #f9a825, #ef6c00)', tracks: [cinematic, trap, synthwave] },
    { title: 'Gym / Fight', cover: 'linear-gradient(160deg, #b71c1c, #212121)', tracks: [cyberpunk, skyline, trap] },
    { title: 'Night Drive', cover: 'linear-gradient(160deg, #4a148c, #0d47a1)', tracks: [synthwave, cyberpunk, cinematic] },
    { title: 'Release Radar', cover: 'linear-gradient(160deg, #00c853, #1b5e20)', tracks: [trap, skyline, cinematic, cyberpunk, synthwave] },
    { title: 'Coding Mode', cover: 'linear-gradient(160deg, #263238, #00b8d4)', tracks: [synthwave, cinematic] },
  ]

  const { xs } = useDisplay()
  const slides = useTemplateRef('slides')
  const selected = shallowRef(0)
  const current = shallowRef(skyline)
  const queue = shallowRef(playlists[0].tracks)
  const playing = shallowRef(false)
  const hovered = shallowRef(null)
  const volume = shallowRef(80)
  const shuffle = shallowRef(false)
  const repeat = shallowRef(false)

  // pause only: a global play hotkey would start this demo from anywhere on the page
  useHotkey('space', e => {
    if (!playing.value || e.target.closest('button, a, [tabindex]')) return

    e.preventDefault()
    playing.value = false
  }, { preventDefault: false })

  function play (track, list) {
    current.value = track
    queue.value = list
    playing.value = true
  }

  function skip (step) {
    const list = queue.value
    const index = list.indexOf(current.value)
    const next = shuffle.value && list.length > 1
      ? (index + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
      : (index + step + list.length) % list.length

    current.value = list[next]
  }

  function format (seconds) {
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
  }

  const levels = shallowRef([0.4, 0.8, 0.6, 0.3])
  let timer = -1

  watch(playing, active => {
    clearInterval(timer)
    if (active) {
      timer = setInterval(() => {
        levels.value = levels.value.map(() => 0.2 + Math.random() * 0.8)
      }, 180)
    }
  }, { immediate: true })

  onScopeDispose(() => clearInterval(timer))
</script>

<style scoped>
  .player {
    display: grid;
    grid-template-columns: 30% 40% 30%;
    justify-content: space-between;
    align-items: center;
  }

  .player--compact {
    grid-template-columns: minmax(min-content, 1fr) minmax(min-content, 60%) minmax(min-content, 1fr);
    gap: 8px;
  }

  .player :deep(.v-audio-controls__progress) {
    order: 1;
  }
</style>
