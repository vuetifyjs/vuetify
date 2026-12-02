<template>
  <v-video
    ref="player"
    aspect-ratio="16 / 9"
    image="https://cdn.vuetifyjs.com/docs/images/components/v-video/vt-big-buck-bunny.jpg"
    max-width="800"
    src="https://cdn.vuetifyjs.com/docs/images/components/v-video/vt-big-buck-bunny.mp4"
    eager
  >
    <template v-slot:overlay>
      <div
        v-if="disclaimer"
        class="align-self-start d-flex align-center ga-2 ps-4 pe-2 py-1 rounded-pill text-body-small bg-black"
      >
        Quality options are a mockup, only speed applies to this video.

        <v-icon-btn
          aria-label="Close"
          icon="$close"
          icon-size="16"
          size="24"
          variant="text"
          @click="disclaimer = false"
        ></v-icon-btn>
      </div>
    </template>

    <template v-slot:append>
      <v-menu
        :close-on-content-click="false"
        location="top end"
        attach
        @update:model-value="view = 'main'"
      >
        <template v-slot:activator="{ props }">
          <v-icon-btn v-bind="props" icon="mdi-cog"></v-icon-btn>
        </template>

        <v-card min-width="200">
          <v-window v-model="view">
            <v-window-item value="main">
              <v-list prepend-gap="16">
                <v-list-item
                  prepend-icon="mdi-high-definition"
                  title="Quality"
                  @click="view = 'quality'"
                >
                  <template v-slot:append>
                    <span class="ms-4">{{ qualityLabel }}</span>
                    <v-icon icon="$next" end></v-icon>
                  </template>
                </v-list-item>

                <v-list-item
                  prepend-icon="mdi-play-speed"
                  title="Speed"
                  @click="view = 'speed'"
                >
                  <template v-slot:append>
                    <span class="ms-4">{{ speedLabel }}</span>
                    <v-icon icon="$next" end></v-icon>
                  </template>
                </v-list-item>
              </v-list>
            </v-window-item>

            <v-window-item value="quality">
              <v-list max-height="260" prepend-gap="16">
                <v-list-item
                  prepend-icon="$prev"
                  title="Quality"
                  @click="view = 'main'"
                ></v-list-item>

                <v-divider></v-divider>

                <v-list-item
                  v-for="option in qualityOptions"
                  :key="option.value"
                  :append-icon="option.value === level ? '$complete' : undefined"
                  :title="option.title"
                  @click="setLevel(option.value)"
                ></v-list-item>
              </v-list>
            </v-window-item>

            <v-window-item value="speed">
              <v-list max-height="220" prepend-gap="16">
                <v-list-item
                  prepend-icon="$prev"
                  title="Speed"
                  @click="view = 'main'"
                ></v-list-item>

                <v-divider></v-divider>

                <v-list-item
                  v-for="option in speedOptions"
                  :key="option.value"
                  :append-icon="option.value === speed ? '$complete' : undefined"
                  :title="option.title"
                  @click="setSpeed(option.value)"
                ></v-list-item>
              </v-list>
            </v-window-item>
          </v-window>
        </v-card>
      </v-menu>
    </template>
  </v-video>
</template>

<script setup>
  import { computed, shallowRef } from 'vue'

  // With HLS: install hls.js, remove the `src` prop and uncomment
  // import Hls from 'hls.js'
  // import { onBeforeUnmount, onMounted } from 'vue'
  // const hls = new Hls()
  // hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => levels.value = data.levels)
  // hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => activeLevel.value = data.level)
  // onMounted(() => {
  //   hls.loadSource('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8')
  //   hls.attachMedia(player.value.video)
  // })
  // onBeforeUnmount(() => hls.destroy())

  const player = shallowRef()
  const view = shallowRef('main')
  const disclaimer = shallowRef(true)
  const levels = shallowRef([{ height: 480 }, { height: 720 }, { height: 1080 }])
  const level = shallowRef(-1)
  const activeLevel = shallowRef(-1)
  const speed = shallowRef(1)

  const speedOptions = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
    .map(rate => ({ value: rate, title: rate === 1 ? 'Normal' : `${rate}×` }))

  const qualityOptions = computed(() => [
    { value: -1, title: 'Auto' },
    ...levels.value.map((item, index) => ({ value: index, title: `${item.height}p` })).reverse(),
  ])

  const speedLabel = computed(() => speedOptions.find(option => option.value === speed.value).title)

  const qualityLabel = computed(() => {
    const active = levels.value[activeLevel.value]
    if (level.value !== -1) return `${levels.value[level.value].height}p`
    return active ? `Auto (${active.height}p)` : 'Auto'
  })

  function setLevel (value) {
    level.value = value
    // hls.currentLevel = value
    view.value = 'main'
  }

  function setSpeed (rate) {
    speed.value = rate
    player.value.video.playbackRate = rate
    view.value = 'main'
  }
</script>
