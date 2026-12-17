<template>
  <v-container max-width="500">
    <v-mask-input
      ref="field"
      v-model="account"
      :hint="confirming ? 'Retype the first 2 digits to confirm the pasted number' : undefined"
      :rules="[isValid]"
      label="Account number"
      mask="## #### #### #### #### #### ####"
      persistent-hint
      @click="onClick"
      @paste="onPaste"
    ></v-mask-input>
  </v-container>
</template>

<script setup>
  import { nextTick, shallowRef, useTemplateRef, watch } from 'vue'

  const field = useTemplateRef('field')
  const account = shallowRef('')
  const confirming = shallowRef(false)

  watch(account, value => {
    if (!value.includes('_')) confirming.value = false
  })

  async function onPaste () {
    await nextTick()

    if (account.value.length !== 26) return

    account.value = '__' + account.value.slice(2)
    confirming.value = true

    await nextTick()
    field.value.setSelectionRange(0, 2)
  }

  function onClick () {
    if (confirming.value) field.value.setSelectionRange(0, 2)
  }

  function isValid (value) {
    if (!value) return true
    if (value.length !== 26 || value.includes('_')) return 'Enter all 26 digits'

    return BigInt(value.slice(2) + '2521' + value.slice(0, 2)) % 97n === 1n || 'Check the account number'
  }
</script>
