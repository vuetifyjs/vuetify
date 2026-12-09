<template>
  <ExamplesUsageExample
    v-model="model"
    :code="code"
    :name="name"
    :options="options"
  >
    <v-date-picker
      v-bind="props"
      v-model="date"
      class="mx-auto"
      elevation="5"
    ></v-date-picker>

    <template v-slot:configuration>
      <v-select
        v-model="color"
        :items="colors"
        label="Color"
        clearable
        hide-details
      ></v-select>

      <v-slider
        v-model="roundedIndex"
        :ticks="Object.fromEntries(roundedOptions.map((v, i) => [i, v]))"
        label="Rounded"
        max="4"
        min="0"
        step="1"
      ></v-slider>

      <!-- <v-checkbox v-model="hideActions" label="Hide actions"></v-checkbox> -->
      <v-checkbox v-model="adjacent" label="Show adjacent months"></v-checkbox>
      <v-checkbox v-model="wheel" label="Wheel"></v-checkbox>
    </template>
  </ExamplesUsageExample>
</template>

<script setup>
  const name = 'v-date-picker'
  const model = ref('default')
  const date = ref()
  const options = ['modal']
  // const hideActions = ref(false)
  const adjacent = ref(false)
  const wheel = ref(false)
  const colors = ['primary', '#ac46ff', 'orange-darken-2']
  const color = ref()
  const roundedOptions = ['0', 'sm', 'md', 'lg', 'xl']
  const roundedIndex = ref(2)

  const controlVariant = toRef(() => model.value !== 'default' ? model.value : undefined)

  const props = computed(() => {
    return {
      color: color.value || undefined,
      'control-variant': controlVariant.value,
      rounded: roundedIndex.value !== 2 ? roundedOptions[roundedIndex.value] : undefined,
      // 'hide-actions': hideActions.value || undefined,
      'show-adjacent-months': adjacent.value || undefined,
      wheel: wheel.value || undefined,
    }
  })

  const slots = computed(() => {
    return ''
  })

  const code = computed(() => {
    return `<v-date-picker${propsToString(props.value)}>${slots.value}</v-date-picker>`
  })
</script>
