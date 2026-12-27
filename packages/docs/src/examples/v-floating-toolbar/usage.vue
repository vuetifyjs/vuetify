<template>
  <ExamplesUsageExample
    v-model="model"
    :code="code"
    :name="name"
    :options="options"
  >
    <div class="d-flex justify-center pa-4">
      <v-floating-toolbar v-bind="props">
        <template v-slot:prepend>
          <v-btn icon="mdi-magnify"></v-btn>
          <v-btn icon="mdi-filter-variant"></v-btn>
        </template>

        <v-btn color="primary" icon="mdi-pencil" variant="flat"></v-btn>

        <template v-slot:append>
          <v-btn icon="mdi-tag-outline"></v-btn>
          <v-btn icon="mdi-dots-vertical"></v-btn>
        </template>
      </v-floating-toolbar>
    </div>

    <template v-slot:configuration>
      <v-select v-model="direction" :items="['horizontal', 'vertical']" label="Direction"></v-select>

      <v-checkbox v-model="collapsed" label="Collapsed"></v-checkbox>
    </template>
  </ExamplesUsageExample>
</template>

<script setup>
  const name = 'v-floating-toolbar'
  const model = ref('default')
  const collapsed = ref()
  const direction = ref('horizontal')
  const options = ['bordered']
  const props = computed(() => {
    return {
      border: model.value === 'bordered' ? true : undefined,
      collapsed: collapsed.value || undefined,
      direction: direction.value === 'horizontal' ? undefined : direction.value,
    }
  })

  const slots = computed(() => {
    return `
  <template v-slot:prepend>
    <v-btn icon="mdi-magnify"></v-btn>
    <v-btn icon="mdi-filter-variant"></v-btn>
  </template>

  <v-btn color="primary" icon="mdi-pencil" variant="flat"></v-btn>

  <template v-slot:append>
    <v-btn icon="mdi-tag-outline"></v-btn>
    <v-btn icon="mdi-dots-vertical"></v-btn>
  </template>
`
  })

  const code = computed(() => {
    return `<${name}${propsToString(props.value)}>${slots.value}</${name}>`
  })
</script>
