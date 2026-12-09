<template>
  <v-container max-width="500">
    <v-password-input
      v-model="password"
      :messages="capsLock ? 'Caps Lock is on' : undefined"
      label="Password"
      variant="outlined"
      @blur="capsLock = false"
      @keydown="checkCapsLock"
      @keyup="checkCapsLock"
      @mousedown="checkCapsLock"
    >
      <template v-slot:append-inner>
        <v-icon v-if="capsLock" color="warning" icon="mdi-alert-circle-outline"></v-icon>
      </template>
    </v-password-input>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const password = shallowRef('')
  const capsLock = shallowRef(false)

  function checkCapsLock (event) {
    capsLock.value = event.getModifierState('CapsLock')
  }
</script>
