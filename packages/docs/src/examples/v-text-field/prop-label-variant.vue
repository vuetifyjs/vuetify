<template>
  <v-responsive
    class="mx-auto"
    max-width="344"
  >
    <v-text-field
      label="Auto"
      label-variant="auto"
    ></v-text-field>

    <v-text-field
      label="Fixed"
      label-variant="fixed"
    ></v-text-field>

    <v-text-field
      color="primary"
      label="Adjacent"
      label-variant="adjacent"
    >
      <template v-slot:label-append>
        <span class="text-error ms-1">*</span>
      </template>
    </v-text-field>

    <v-text-field
      label="Inline"
      label-variant="inline"
    ></v-text-field>
  </v-responsive>
</template>
