<template>
  <Shell title="twin: confirm before move">
    <template #intro>vuedraggable's <code>:move</code> is sync, so a dialog can only run after the DOM already moved. Keep a snapshot and restore it on cancel.</template>
    <v-card max-width="420">
      <v-list>
        <draggable v-model="items" handle=".handle" item-key="id" @change="onChange">
          <template #item="{ element }">
            <v-list-item :title="element.title">
              <template #prepend>
                <v-icon class="handle" icon="mdi-drag" style="cursor: grab" />
              </template>
            </v-list-item>
          </template>
        </draggable>
      </v-list>
    </v-card>
    <v-dialog v-model="dialog" max-width="360" persistent>
      <v-card title="Move item?" :text="pending && `Move “${pending.element.title}” to position ${pending.newIndex + 1}?`">
        <template #actions>
          <v-btn text="Cancel" @click="decide(false)" />
          <v-btn text="Move" @click="decide(true)" />
        </template>
      </v-card>
    </v-dialog>
  </Shell>
</template>

<script setup>
  import { ref, shallowRef } from 'vue'
  import draggable from 'vuedraggable'
  import Shell from '../../../dnd/Shell.vue'
  import { tasks } from '../../../dnd/data'

  const items = ref(tasks(6))
  const dialog = shallowRef(false)
  const pending = shallowRef()
  let snapshot = items.value.slice()

  function onChange (e) {
    if (!e.moved) return
    pending.value = e.moved
    dialog.value = true
  }

  function decide (ok) {
    if (ok) snapshot = items.value.slice()
    else items.value = snapshot.slice()
    dialog.value = false
  }
</script>
