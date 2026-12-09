<template>
  <v-app theme="dark">
    <v-navigation-drawer v-model:width="drawerWidth" min-width="180" max-width="480" resizable>
      <v-list density="compact" nav>
        <v-list-subheader>Resizable drawer ({{ drawerWidth }}px)</v-list-subheader>
        <v-list-item v-for="page in pages" :key="page.path" :title="page.title" :to="page.path" />
      </v-list>
    </v-navigation-drawer>
    <v-main>
      <v-container max-width="900">
        <h1 class="text-h5 mb-1">VSplitter + drawer <code>resizable</code></h1>
        <p class="text-body-2 text-medium-emphasis mb-6">Drag or focus the handles (arrows, PageUp/PageDown, Home/End, Enter cycles snap points).</p>

        <div class="d-flex flex-column ga-8">
          <section>
            percent: <code>v-model="{{ split }}"</code>, <code>min="20" max="80"</code>, <code>:snap="[25, 50, 75]"</code>
            <v-sheet border class="mt-2" height="200" rounded>
              <v-splitter v-model="split" :snap="[25, 50, 75]" max="80" min="20" style="height: 100%">
                <template #start><div class="pa-4">Start</div></template>
                <template #end><div class="pa-4">End</div></template>
              </v-splitter>
            </v-sheet>
          </section>

          <section>
            px: <code>v-model="{{ sidebar }}"</code>, <code>min="160px" max="60"</code>, nested vertical splitter
            <v-sheet border class="mt-2" height="320" rounded>
              <v-splitter v-model="sidebar" max="60" min="160px" style="height: 100%">
                <template #start><v-list :items="['Inbox', 'Sent', 'Drafts']" density="compact" /></template>
                <template #end>
                  <v-splitter v-model="preview" orientation="vertical" style="height: 100%">
                    <template #start><div class="pa-4">Message list</div></template>
                    <template #end><div class="pa-4">Preview</div></template>
                  </v-splitter>
                </template>
              </v-splitter>
            </v-sheet>
          </section>
        </div>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
  import { shallowRef } from 'vue'
  import { useRouter } from 'vue-router'

  const pages = useRouter().getRoutes().filter(r => r.path.startsWith('/dnd/') && !r.path.includes('/twin/')).map(r => ({ path: r.path, title: r.path.split('/').pop() }))
  const drawerWidth = shallowRef(256)
  const split = shallowRef(50)
  const sidebar = shallowRef('200px')
  const preview = shallowRef(40)
</script>
