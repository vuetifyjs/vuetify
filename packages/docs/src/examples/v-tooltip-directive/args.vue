<template>
  <div class="d-flex flex-wrap justify-center ga-4 py-8">
    <v-btn v-tooltip:start="'Tooltip at the start'">
      Start
    </v-btn>

    <v-btn v-tooltip:end="'Tooltip at the end'">
      End
    </v-btn>

    <v-btn v-tooltip:top="'Tooltip at the top'">
      Top
    </v-btn>

    <v-btn v-tooltip:bottom="'Tooltip at the bottom'">
      Bottom
    </v-btn>

    <v-btn v-tooltip:bottom-end="'Tooltip at the bottom end'">
      Bottom end
    </v-btn>
  </div>
</template>
