<template>
  <v-container max-width="500">
    <v-password-input
      :messages="messages"
      label="Password"
      variant="outlined"
      @keydown="onKey"
      @keyup="onKey"
    ></v-password-input>
  </v-container>
</template>

<script setup>
  import { computed, shallowRef } from 'vue'

  const capsLock = shallowRef(false)
  const numLockOff = shallowRef(false)

  const messages = computed(() => [
    capsLock.value && 'Caps Lock is on',
    numLockOff.value && 'Num Lock is off',
  ].filter(Boolean))

  function onKey (e) {
    if (e.key === 'CapsLock') {
      // events of the CapsLock key itself may still report the previous state
      if (e.type === 'keydown') capsLock.value = !capsLock.value
      else if (!e.getModifierState('CapsLock')) capsLock.value = false
      return
    }

    capsLock.value = e.getModifierState('CapsLock')
    numLockOff.value = /^Numpad\d$/.test(e.code) && !/\d/.test(e.key)
  }
</script>

<script>
  export default {
    data: () => ({
      capsLock: false,
      numLockOff: false,
    }),

    computed: {
      messages () {
        return [
          this.capsLock && 'Caps Lock is on',
          this.numLockOff && 'Num Lock is off',
        ].filter(Boolean)
      },
    },

    methods: {
      onKey (e) {
        if (e.key === 'CapsLock') {
          if (e.type === 'keydown') this.capsLock = !this.capsLock
          else if (!e.getModifierState('CapsLock')) this.capsLock = false
          return
        }

        this.capsLock = e.getModifierState('CapsLock')
        this.numLockOff = /^Numpad\d$/.test(e.code) && !/\d/.test(e.key)
      },
    },
  }
</script>
