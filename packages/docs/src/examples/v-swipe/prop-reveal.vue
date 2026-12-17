<template>
  <v-sheet class="pa-4 overflow-x-hidden" color="surface-light">
    <v-list class="overflow-visible" lines="two" segmented>
      <v-swipe
        v-for="file in files"
        :key="file.id"
        v-model="revealed[file.id]"
        :reveal="130"
      >
        <template v-slot:end>
          <v-defaults-provider :defaults="{ VBtn: { color: 'primary', height: '100%', rounded: 'pill', width: 40 } }">
            <div class="d-flex ga-1 h-100">
              <v-btn icon="mdi-pin" variant="tonal" @click="close(file)"></v-btn>
              <v-btn icon="mdi-share-variant" variant="tonal" @click="close(file)"></v-btn>
              <v-btn icon="mdi-delete" variant="flat" @click="remove(file)"></v-btn>
            </div>
          </v-defaults-provider>
        </template>

        <template v-slot:default="{ swipe }">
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
                  <v-list-item title="Show actions" @click="swipe('end')"></v-list-item>
                </v-list>
              </v-menu>
            </template>
          </v-list-item>
        </template>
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
