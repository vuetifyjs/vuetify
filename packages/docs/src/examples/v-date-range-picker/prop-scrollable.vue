<template>
  <div class="mx-auto py-8" style="max-width: 400px">
    <v-dialog
      v-model="dialog"
      :fullscreen="mobile"
      width="auto"
      @after-leave="confirm?.cancel()"
    >
      <template v-slot:activator="{ props: activatorProps }">
        <v-text-field
          :model-value="range.map(formatDate).join(' – ')"
          label="Date range"
          prepend-inner-icon="mdi-calendar-range"
          variant="outlined"
          v-bind="activatorProps"
          clearable
          hide-details
          readonly
          @click:clear="range = []"
        ></v-text-field>
      </template>

      <v-confirm-edit
        ref="confirm"
        v-model="range"
        hide-actions
        @cancel="dialog = false"
        @save="dialog = false"
      >
        <template v-slot:default="{ model: proxy, save, cancel, isPristine }">
          <v-card :rounded="mobile ? 0 : 'lg'">
            <v-toolbar v-if="mobile" color="transparent">
              <v-btn aria-label="Close" icon="mdi-close" @click="cancel"></v-btn>
              <v-spacer></v-spacer>
              <v-btn :disabled="isPristine" text="Save" @click="save"></v-btn>
            </v-toolbar>

            <v-date-range-picker
              v-model="proxy.value"
              min-width="350"
              scrollable
            >
              <template v-if="!mobile" v-slot:footer>
                <v-btn :disabled="!proxy.value.length" text="Clear" @click="proxy.value = []"></v-btn>
                <v-spacer></v-spacer>
                <v-btn text="Cancel" @click="cancel"></v-btn>
                <v-btn :disabled="isPristine" text="Save" @click="save"></v-btn>
              </template>
            </v-date-range-picker>
          </v-card>
        </template>
      </v-confirm-edit>
    </v-dialog>
  </div>
</template>

<script setup>
  import { shallowRef } from 'vue'
  import { useDate, useDisplay } from 'vuetify'

  const adapter = useDate()
  const { xs: mobile } = useDisplay()
  const today = adapter.date()
  const dialog = shallowRef(false)
  const confirm = shallowRef()
  const range = shallowRef([today, adapter.addDays(today, 4)])

  function formatDate (value) {
    return adapter.format(adapter.date(value), 'keyboardDate')
  }
</script>
