<template>
  <ExamplesUsageExample
    v-model="model"
    :code="code"
    :name="name"
    :options="options"
  >
    <v-sheet class="text-center" height="420">
      <v-fab icon="mdi-pencil" size="large">
        <v-icon></v-icon>

        <v-speed-dial
          v-model="open"
          activator="parent"
          v-bind="props"
        >
          <v-btn key="1" color="success" icon="$success"></v-btn>
          <v-btn key="2" color="info" icon="$info"></v-btn>
          <v-btn key="3" color="warning" icon="$warning"></v-btn>
          <v-btn key="4" color="error" icon="$error"></v-btn>
        </v-speed-dial>
      </v-fab>
    </v-sheet>

    <template v-slot:configuration>
      <h5 class="pl-2 my-0">Location</h5>
      <div class="pl-2 text-body-small text-medium-emphasis">({{ location }})</div>
      <v-radio-group
        v-model="location"
        class="pa-1 mb-2"
        density="compact"
        hide-details
      >
        <div class="d-flex">
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio value="top left"></v-radio>
          <v-radio value="top center"></v-radio>
          <v-radio value="top right"></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
        </div>
        <div class="d-flex">
          <v-radio value="left top"></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio value="right top"></v-radio>
        </div>
        <div class="d-flex">
          <v-radio value="left center"></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio value="center"></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio value="right center"></v-radio>
        </div>
        <div class="d-flex">
          <v-radio value="left bottom"></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio value="right bottom"></v-radio>
        </div>
        <div class="d-flex">
          <v-radio class="opacity-0" disabled></v-radio>
          <v-radio value="bottom left"></v-radio>
          <v-radio value="bottom center"></v-radio>
          <v-radio value="bottom right"></v-radio>
          <v-radio class="opacity-0" disabled></v-radio>
        </div>
      </v-radio-group>

      <h5 class="pl-2 my-0">Transition</h5>
      <v-radio-group
        v-model="transition"
        class="pa-1"
        density="compact"
        hide-details
      >
        <v-radio
          v-for="item in transitions"
          :key="item.value"
          :label="item.title"
          :value="item.value"
        ></v-radio>
      </v-radio-group>
    </template>
  </ExamplesUsageExample>
</template>

<script setup>
  const name = 'v-speed-dial'
  const model = shallowRef('default')
  const options = []
  const location = shallowRef('bottom center')
  const transition = shallowRef('fade-transition')
  const transitions = [
    { title: 'Fade', value: 'fade-transition' },
    { title: 'Scale', value: 'scale-transition' },
    { title: 'Slide x', value: 'slide-x-transition' },
    { title: 'Slide x reverse', value: 'slide-x-reverse-transition' },
    { title: 'Slide y', value: 'slide-y-transition' },
    { title: 'Slide y reverse', value: 'slide-y-reverse-transition' },
  ]
  const props = shallowRef({
    location: location.value,
    transition: transition.value,
  })

  const open = shallowRef(false)

  watch([location, transition], () => {
    open.value = false
    setTimeout(() => {
      props.value = {
        location: location.value,
        transition: transition.value,
      }
      open.value = true
    }, 400)
  })

  const slots = computed(() => {
    return `
  <template v-slot:activator="{ props: activatorProps }">
    <v-fab
      v-bind="activatorProps"
      size="large"
      icon="mdi-pencil"
    ></v-fab>
  </template>

  <v-btn key="1" color="success" icon="$success"></v-btn>
  <v-btn key="2" color="info" icon="$info"></v-btn>
  <v-btn key="3" color="warning" icon="$warning"></v-btn>
  <v-btn key="4" color="error" icon="$error"></v-btn>
`
  })

  const code = computed(() => {
    return `<${name}${propsToString(props.value)}>${slots.value}</${name}>`
  })
</script>

<style scoped>
  ::v-deep(.v-radio) {
    flex-grow: 0 !important;
  }
</style>
