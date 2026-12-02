<template>
  <div class="library">
    <div class="d-flex flex-column ga-2">
      <div class="text-label-large">Tracks</div>
      <v-card
        v-for="track in tracks"
        :key="track.id"
        color="surface-light"
        tabindex="0"
        v-drag="{
          data: track,
          group: 'tracks',
          onStart: () => { dragged = track },
          onEnd: () => { dragged = null },
        }"
      >
        <div class="d-flex align-center ga-4 pa-2 pe-4">
          <v-avatar :color="track.color" rounded="sm">
            <v-icon icon="mdi-music-note"></v-icon>
          </v-avatar>
          <div class="flex-1-1 min-w-0">
            <div class="text-body-large text-truncate">{{ track.title }}</div>
            <div class="text-medium-emphasis text-body-small text-truncate">{{ track.artist }}</div>
          </div>
          <v-chip :text="`${track.bpm} BPM`"></v-chip>
          <span class="text-medium-emphasis text-body-small">{{ duration(track.seconds) }}</span>
        </div>
      </v-card>
      <div v-if="!tracks.length" class="text-medium-emphasis text-body-medium pa-4">All tracks sorted into playlists</div>
    </div>

    <div class="d-flex flex-column ga-2">
      <div class="text-label-large">Playlists</div>
      <v-card
        v-for="playlist in playlists"
        :key="playlist.name"
        :class="zoneClass(playlist)"
        :style="{ '--zone-color': playlist.color }"
        class="zone"
        color="surface-light"
        v-drop="{ group: 'tracks', canDrop: p => accepts(playlist, p.data), onDrop: p => add(playlist, p.data) }"
      >
        <div class="d-flex align-center ga-4 pa-3">
          <v-avatar :color="playlist.color" rounded="sm" size="48">
            <v-icon :icon="playlist.icon"></v-icon>
          </v-avatar>
          <div class="flex-1-1 min-w-0">
            <div class="text-body-large">{{ playlist.name }}</div>
            <div class="text-medium-emphasis text-body-small">
              {{ dragged && !accepts(playlist, dragged) ? playlist.rule : summary(playlist) }}
            </div>
          </div>
        </div>
      </v-card>
    </div>
  </div>
</template>

<script setup>
  import { ref, shallowRef } from 'vue'

  const tracks = ref([
    { id: 1, title: 'Midnight City', artist: 'M83', seconds: 243, bpm: 105, color: '#5C6BC0' },
    { id: 2, title: 'Electric Feel', artist: 'MGMT', seconds: 229, bpm: 103, color: '#26A69A' },
    { id: 3, title: 'Breezeblocks', artist: 'alt-J', seconds: 227, bpm: 150, color: '#EF5350' },
    { id: 4, title: 'Tame', artist: 'Pixies', seconds: 115, bpm: 168, color: '#FFA726' },
    { id: 5, title: 'Little Dark Age', artist: 'MGMT', seconds: 299, bpm: 98, color: '#AB47BC' },
  ])
  const playlists = ref([
    { name: 'Road trip', icon: 'mdi-car', color: '#29B6F6', tracks: [] },
    { name: 'Late night', icon: 'mdi-weather-night', color: '#7E57C2', tracks: [] },
    { name: 'Workout', icon: 'mdi-run', color: '#FF7043', tracks: [], minBpm: 120, rule: 'Needs 120+ BPM' },
  ])
  const dragged = shallowRef(null)

  function duration (seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }

  function summary (playlist) {
    const total = playlist.tracks.reduce((sum, track) => sum + track.seconds, 0)
    const count = playlist.tracks.length
    return count ? `${count} ${count === 1 ? 'track' : 'tracks'} · ${duration(total)}` : 'Empty'
  }

  function accepts (playlist, track) {
    return !playlist.minBpm || track.bpm >= playlist.minBpm
  }

  function zoneClass (playlist) {
    if (!dragged.value) return null
    return accepts(playlist, dragged.value) ? 'zone--target' : 'zone--refused'
  }

  function add (playlist, track) {
    playlist.tracks.push(track)
    tracks.value = tracks.value.filter(item => item !== track)
  }
</script>

<style scoped>
  .library {
    display: grid;
    grid-template-columns: 3fr 2fr;
    gap: 24px;
  }

  .zone {
    outline: 2px dashed transparent;
    outline-offset: -2px;
    transition: opacity .15s, scale .15s;
  }

  .zone--target {
    outline-color: var(--zone-color);
  }

  .zone--refused {
    opacity: .35;
  }

  .zone[data-v-drop-over] {
    outline-style: solid;
    scale: 1.03;
  }
</style>
