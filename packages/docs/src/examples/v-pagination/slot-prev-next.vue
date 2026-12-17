<template>
  <v-container class="overflow-hidden">
    <v-pagination
      v-model="page"
      :length="10"
    >
      <template v-slot:prev="{ icon, onClick, disabled }">
        <v-btn
          :disabled="disabled"
          :prepend-icon="icon"
          text="Previous"
          variant="text"
          @click="onClick"
        ></v-btn>
      </template>

      <template v-slot:next="{ icon, onClick, disabled }">
        <v-btn
          :append-icon="icon"
          :disabled="disabled"
          text="Next"
          variant="text"
          @click="onClick"
        ></v-btn>
      </template>
    </v-pagination>
  </v-container>
</template>

<script setup>
  import { ref } from 'vue'

  const page = ref(1)
</script>
