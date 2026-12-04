<template>
  <v-container max-width="500">
    <div>
      <v-password-input
        v-model="password"
        v-model:focused="focused"
        :rules="[v => requirements.every(r => r.test(v ?? '')) || 'Password does not meet the requirements']"
        hide-details="auto"
        label="New password"
        validate-on="invalid-input"
        variant="outlined"
      ></v-password-input>

      <v-menu
        :capture-focus="false"
        :close-on-content-click="false"
        :model-value="focused"
        :open-on-click="false"
        activator="parent"
        location="bottom end"
        min-width="0"
        offset="8"
        persistent
      >
        <v-list density="compact" slim>
          <v-list-item
            v-for="requirement in requirements"
            :key="requirement.text"
            :base-color="requirement.test(password ?? '') ? undefined : 'surface-variant'"
            :prepend-icon="requirement.test(password ?? '') ? 'mdi-check-circle' : 'mdi-checkbox-blank-circle-outline'"
            :title="requirement.text"
          ></v-list-item>
        </v-list>
      </v-menu>
    </div>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const password = shallowRef('')
  const focused = shallowRef(false)

  const requirements = [
    { text: 'At least 12 characters', test: v => v.length >= 12 },
    { text: 'A lowercase letter', test: v => /\p{Ll}/u.test(v) },
    { text: 'An uppercase letter', test: v => /\p{Lu}/u.test(v) },
    { text: 'A number', test: v => /\d/.test(v) },
  ]
</script>
