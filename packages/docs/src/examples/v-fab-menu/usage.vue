<template>
  <ExamplesUsageExample
    v-model="model"
    :code="code"
    :name="name"
    :options="options"
  >
    <v-sheet class="position-relative" height="360">
      <v-fab
        :color="color"
        :icon="open ? 'mdi-close' : 'mdi-plus'"
        :location="applied"
        size="large"
        absolute
      >
        <v-icon></v-icon>

        <v-fab-menu v-model="open" :color="color">
          <v-fab-menu-item prepend-icon="mdi-file-document-outline" text="Note"></v-fab-menu-item>
          <v-fab-menu-item prepend-icon="mdi-format-list-checks" text="List"></v-fab-menu-item>
          <v-fab-menu-item prepend-icon="mdi-image-outline" text="Photo"></v-fab-menu-item>
          <v-fab-menu-item prepend-icon="mdi-microphone" text="Voice memo"></v-fab-menu-item>
        </v-fab-menu>
      </v-fab>
    </v-sheet>

    <template v-slot:configuration>
      <v-select
        v-model="color"
        :items="colors"
        label="Color"
        clearable
      ></v-select>
      <div class="text-body-small text-medium-emphasis mt-4">Location</div>
      <v-radio-group v-model="location" density="compact" hide-details>
        <div v-for="row in locations" :key="row[0]" class="d-flex">
          <v-radio
            v-for="value in row"
            :key="value"
            :class="['flex-grow-0', { 'opacity-20': value.startsWith('center') }]"
            :disabled="value.startsWith('center')"
            :value="value"
          ></v-radio>
        </div>
      </v-radio-group>
    </template>
  </ExamplesUsageExample>
</template>

<script setup>
  const name = 'v-fab-menu'
  const model = shallowRef('default')
  const options = []
  const location = shallowRef('bottom end')
  const locations = [
    ['top start', 'top center', 'top end'],
    ['center start', 'center center', 'center end'],
    ['bottom start', 'bottom center', 'bottom end'],
  ]
  const open = shallowRef(false)
  const applied = shallowRef(location.value)

  let timeout

  watch(location, () => {
    open.value = false
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      applied.value = location.value
      open.value = true
    }, 400)
  })

  const color = shallowRef('primary')
  const colors = ['primary', 'secondary', 'surface-variant']

  const fabProps = computed(() => {
    return {
      color: color.value || undefined,
      icon: 'mdi-plus',
      location: location.value,
      size: 'large',
      absolute: true,
    }
  })

  const menuProps = computed(() => {
    return {
      color: color.value || undefined,
    }
  })

  const code = computed(() => {
    return `<v-fab${propsToString(fabProps.value)}>
  <v-icon></v-icon>

  <${name}${propsToString(menuProps.value, [], 2)}>
    <v-fab-menu-item prepend-icon="mdi-file-document-outline" text="Note"></v-fab-menu-item>
    <v-fab-menu-item prepend-icon="mdi-format-list-checks" text="List"></v-fab-menu-item>
    <v-fab-menu-item prepend-icon="mdi-image-outline" text="Photo"></v-fab-menu-item>
    <v-fab-menu-item prepend-icon="mdi-microphone" text="Voice memo"></v-fab-menu-item>
  </${name}>
</v-fab>`
  })
</script>
