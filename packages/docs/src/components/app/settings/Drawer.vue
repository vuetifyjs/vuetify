<template>
  <v-navigation-drawer
    id="settings-drawer"
    v-model="app.settings"
    :location="isRtl ? 'left' : 'right'"
    width="350"
    disable-route-watcher
    temporary
    touchless
  >
    <template v-if="opened">
      <v-toolbar :title="t('settings.header')" flat>
        <template #append>
          <v-btn
            icon="mdi-close"
            variant="flat"
            @click="app.settings = false"
          />
        </template>
      </v-toolbar>

      <v-divider />

      <v-container class="px-3 py-3">
        <AppSettingsOptions />
      </v-container>
    </template>

    <template v-if="opened" #append>
      <AppSettingsAppend />
    </template>
  </v-navigation-drawer>
</template>

<script setup>
  const app = useAppStore()

  const { t } = useI18n()
  const { isRtl } = useRtl()

  const opened = shallowRef(false)
  watch(() => app.settings, value => {
    if (value) opened.value = true
  }, { immediate: true })
</script>
