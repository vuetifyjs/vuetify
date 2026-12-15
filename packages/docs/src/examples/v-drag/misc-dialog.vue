<template>
  <div class="text-center">
    <v-dialog v-model="dialog" :width="size.width">
      <template v-slot:activator="{ props: activatorProps }">
        <v-btn v-bind="activatorProps" text="Open dialog"></v-btn>
      </template>

      <!-- viewport keeps the whole card on screen -->
      <v-card
        :height="size.height"
        class="d-flex flex-column"
        v-drag.viewport.handle="{ position, onMove: move }"
      >
        <v-card-item
          prepend-icon="mdi-drag"
          tabindex="0"
          title="Edit note"
          data-drag-handle
        >
          <template v-slot:append>
            <v-btn
              density="comfortable"
              icon="mdi-close"
              variant="text"
              @click="dialog = false"
            ></v-btn>
          </template>
        </v-card-item>

        <v-divider></v-divider>

        <v-card-text class="d-flex flex-column ga-4 flex-grow-1 overflow-y-auto pb-0">
          <v-text-field class="flex-grow-0" label="Title" hide-details></v-text-field>
          <v-textarea label="Note" hide-details no-resize></v-textarea>
        </v-card-text>

        <v-card-actions class="justify-center py-6">
          <v-btn
            color="primary"
            min-width="120"
            text="Save"
            variant="flat"
            @click="dialog = false"
          ></v-btn>
        </v-card-actions>

        <div
          aria-label="Resize dialog"
          class="resize-grip"
          tabindex="0"
          v-drag="{ translate: false, onStart: startResize, onMove: resize }"
        ></div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
  import { ref, shallowRef } from 'vue'
  import { useRtl } from 'vuetify'

  const { isRtl } = useRtl()

  const dialog = shallowRef(false)
  const position = ref({ x: 0, y: 0 })
  const size = ref({ width: 400, height: 360 })

  function move ({ x, y }) {
    position.value = { x, y }
  }

  let start

  function startResize () {
    start = { ...size.value, ...position.value }
  }

  // The dialog stays centered, so the card shifts by half of what it grows to keep the grip under the pointer
  function resize ({ x, y }) {
    const direction = isRtl.value ? -1 : 1
    const width = Math.min(800, Math.max(300, start.width + x * direction))
    const height = Math.min(600, Math.max(240, start.height + y))

    size.value = { width, height }
    position.value = {
      x: start.x + (width - start.width) / 2 * direction,
      y: start.y + (height - start.height) / 2,
    }
  }
</script>

<style scoped>
  .resize-grip {
    position: absolute;
    inset-block-end: 4px;
    inset-inline-end: 4px;
    width: 12px;
    height: 12px;
    border-block-end: 2px solid rgba(var(--v-theme-on-surface), 0.38);
    border-inline-end: 2px solid rgba(var(--v-theme-on-surface), 0.38);
    box-shadow: none;
    cursor: nwse-resize;
  }

  :global(.v-locale--is-rtl) .resize-grip {
    cursor: nesw-resize;
  }
</style>
