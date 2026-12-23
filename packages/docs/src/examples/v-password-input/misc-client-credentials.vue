<template>
  <v-container max-width="500">
    <v-text-field
      autocomplete="suppress"
      label="Client ID"
      placeholder="xxxxxxxxxxxxxxxxxxx"
      prefix="c-id_"
      variant="outlined"
      persistent-placeholder
    ></v-text-field>

    <v-password-input
      autocomplete="suppress"
      label="Client Secret"
      placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
      prefix="c-key_"
      variant="outlined"
      persistent-placeholder
    ></v-password-input>
  </v-container>
</template>
