<template>
  <AppSheet
    :class="['mb-4 app-table', { 'app-table--collapsed': collapses && !expanded }]"
  >
    <v-table
      ref="table"
      density="comfortable"
      v-bind="$attrs"
    >
      <slot />
    </v-table>

    <div v-if="collapses" class="app-table__toggle">
      <v-btn
        :aria-expanded="expanded"
        :text="t(expanded ? 'show-less' : 'show-more')"
        rounded="0"
        variant="text"
        block
        @click="expanded = !expanded"
      />
    </div>
  </AppSheet>
</template>

<script setup>
  defineOptions({ inheritAttrs: false })

  const props = defineProps({
    collapsible: Boolean,
  })

  const { t } = useI18n()
  const table = useTemplateRef('table')
  const expanded = shallowRef(false)
  const collapses = shallowRef(props.collapsible)

  onMounted(() => {
    // 800 = twice the collapsed max-height below: skip when less would stay hidden than is shown
    collapses.value = props.collapsible && table.value.$el.querySelector('table').offsetHeight > 800
  })
</script>

<style lang="sass">
  .app-table
    overflow: hidden

    tbody > tr > td:first-child
      white-space: nowrap

  .app-table--collapsed .v-table__wrapper
    max-height: 400px
    overflow: hidden
    position: relative

    &::after
      content: ''
      position: absolute
      inset: auto 0 0
      height: 64px
      background: linear-gradient(transparent, rgb(var(--v-theme-surface)))
      pointer-events: none

  .app-table__toggle
    border-top: thin solid rgba(var(--v-border-color), var(--v-border-opacity))
</style>
