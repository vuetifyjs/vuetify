<template>
  <ExamplesUsageExample
    v-model="model"
    :code="code"
    :name="name"
    :options="options"
  >
    <div>
      <v-password-input v-bind="props"></v-password-input>
    </div>

    <template v-slot:configuration>
      <v-checkbox v-model="strength" label="Strength"></v-checkbox>
      <v-checkbox v-model="hideToggle" label="Hide toggle"></v-checkbox>
      <v-checkbox v-model="clearable" label="Clearable"></v-checkbox>
      <v-text-field v-model="label" label="Label" clearable></v-text-field>
    </template>
  </ExamplesUsageExample>
</template>

<script setup>
  const name = 'v-password-input'
  const model = ref('default')
  const options = ['outlined', 'underlined', 'solo', 'solo-filled']
  const strength = ref(false)
  const hideToggle = ref(false)
  const clearable = ref(false)
  const label = ref('Password')

  const props = computed(() => {
    return {
      label: label.value || undefined,
      strength: strength.value || undefined,
      'hide-toggle': hideToggle.value || undefined,
      clearable: clearable.value || undefined,
      variant: model.value !== 'default' ? model.value : undefined,
    }
  })

  const code = computed(() => {
    return `<${name}${propsToString(props.value)}></${name}>`
  })
</script>
