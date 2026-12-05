<template>
  <v-sheet class="pa-4 overflow-x-hidden" color="surface-light">
    <v-list class="overflow-visible" lines="two" segmented>
      <v-swipe
        v-for="file in files"
        :key="file.id"
        :ref="el => swipes[file.id] = el"
        v-model="revealed[file.id]"
        :reveal="126"
      >
        <template v-slot:end>
          <div class="actions">
            <v-btn color="primary" icon="mdi-pin" variant="tonal" @click="close(file)"></v-btn>
            <v-btn color="primary" icon="mdi-share-variant" variant="tonal" @click="close(file)"></v-btn>
            <v-btn color="primary" icon="mdi-delete" variant="flat" @click="remove(file)"></v-btn>
          </div>
        </template>

        <v-list-item
          :subtitle="file.subtitle"
          :title="file.title"
          prepend-icon="mdi-file-document-outline"
          link
        >
          <template v-slot:append>
            <v-menu>
              <template v-slot:activator="{ props }">
                <v-btn
                  v-bind="props"
                  color="medium-emphasis"
                  density="comfortable"
                  icon="mdi-dots-vertical"
                  variant="text"
                  @click.stop
                ></v-btn>
              </template>

              <v-list density="compact">
                <v-list-item title="Show actions" @click="swipes[file.id].swipe('end')"></v-list-item>
              </v-list>
            </v-menu>
          </template>
        </v-list-item>
      </v-swipe>
    </v-list>
  </v-sheet>
</template>

<script setup>
  import { reactive, ref } from 'vue'

  const files = ref([
    { id: 1, title: 'Design review notes', subtitle: 'Edited yesterday' },
    { id: 2, title: 'Budget draft', subtitle: 'Shared with 3 people' },
    { id: 3, title: 'Onboarding checklist', subtitle: 'Edited last week' },
    { id: 4, title: 'Release plan', subtitle: 'Owned by you' },
  ])
  const revealed = reactive({})
  const swipes = {}

  function close (file) {
    revealed[file.id] = null
  }

  function remove (file) {
    files.value = files.value.filter(v => v !== file)
  }
</script>

<script>
  export default {
    data: () => ({
      files: [
        { id: 1, title: 'Design review notes', subtitle: 'Edited yesterday' },
        { id: 2, title: 'Budget draft', subtitle: 'Shared with 3 people' },
        { id: 3, title: 'Onboarding checklist', subtitle: 'Edited last week' },
        { id: 4, title: 'Release plan', subtitle: 'Owned by you' },
      ],
      revealed: {},
    }),
    created () {
      this.swipes = {}
    },
    methods: {
      close (file) {
        this.revealed[file.id] = null
      },
      remove (file) {
        this.files = this.files.filter(v => v !== file)
      },
    },
  }
</script>

<style scoped>
  .actions {
    display: flex;
    gap: 2px;
    height: 100%;
  }

  .actions .v-btn {
    height: 100%;
    width: 40px;
    min-width: 0;
    border-radius: 9999px;
  }
</style>
