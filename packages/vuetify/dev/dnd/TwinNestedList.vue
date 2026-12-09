<template>
  <draggable
    v-model="model"
    :data-depth="depth"
    group="outline"
    handle=".handle"
    item-key="id"
    :move="canMove"
    tag="div"
    style="min-height: 8px"
  >
    <template #item="{ element }">
      <div :data-height="depthOf([element])">
        <v-list-item :title="element.title" density="compact">
          <template #prepend>
            <v-icon class="handle" icon="mdi-drag" style="cursor: grab" />
          </template>
        </v-list-item>
        <div class="pl-6">
          <TwinNestedList v-model="element.children" :depth="depth + 1" :max-depth="maxDepth" />
        </div>
      </div>
    </template>
  </draggable>
</template>

<script setup>
  import draggable from 'vuedraggable'
  import { depthOf } from './data'

  const model = defineModel({ type: Array })
  const props = defineProps({ depth: Number, maxDepth: Number })

  function canMove (e) {
    const target = Number(e.to.dataset.depth)
    const height = Number(e.dragged.dataset.height)
    return target + height - 1 <= props.maxDepth
  }
</script>
