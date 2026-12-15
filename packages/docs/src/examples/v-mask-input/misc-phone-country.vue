<template>
  <v-container max-width="420">
    <div class="d-flex align-start ga-2">
      <v-select
        v-model="country"
        :items="countries"
        aria-label="Country"
        item-title="name"
        max-width="96"
        hide-details
        return-object
        @update:model-value="phone = null"
      >
        <template v-slot:selection="{ item }">
          <svg
            :aria-label="item.name"
            height="16"
            role="img"
            viewBox="0 0 3 2"
            width="24"
          >
            <path v-for="([fill, d], i) in item.flag" :key="i" :d="d" :fill="fill" />
          </svg>
        </template>

        <template v-slot:item="{ props, item }">
          <v-list-item v-bind="props">
            <template v-slot:prepend>
              <svg
                aria-hidden="true"
                class="me-4"
                height="16"
                viewBox="0 0 3 2"
                width="24"
              >
                <path v-for="([fill, d], i) in item.flag" :key="i" :d="d" :fill="fill" />
              </svg>
            </template>

            <template v-slot:append>
              <span class="text-medium-emphasis ms-4">{{ item.code }}</span>
            </template>
          </v-list-item>
        </template>
      </v-select>

      <v-mask-input
        v-model="phone"
        :mask="country.mask"
        :rules="[v => !v || v.length === country.digits && !v.includes('_') || `Enter ${country.digits} digits`]"
        label="Phone number"
        validate-on="blur"
      ></v-mask-input>
    </div>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const countries = [
    {
      name: 'Bolivia',
      code: '+591',
      mask: '+591 #### ####',
      digits: 8,
      flag: [['#007934', 'M0 0h3v2H0z'], ['#f9e300', 'M0 0h3v1.333H0z'], ['#d52b1e', 'M0 0h3v.667H0z']],
    },
    {
      name: 'Chile',
      code: '+56',
      mask: '+56 # #### ####',
      digits: 9,
      flag: [['#d52b1e', 'M0 0h3v2H0z'], ['#fff', 'M0 0h3v1H0z'], ['#0039a6', 'M0 0h1v1H0z'], ['#fff', 'M.5 .25L.556 .423H.738L.591 .53L.647 .702L.5 .595L.353 .702L.409 .53L.262 .423H.444z']],
    },
    {
      name: 'Colombia',
      code: '+57',
      mask: '+57 ### ### ####',
      digits: 10,
      flag: [['#ce1126', 'M0 0h3v2H0z'], ['#003893', 'M0 0h3v1.5H0z'], ['#fcd116', 'M0 0h3v1H0z']],
    },
    {
      name: 'Peru',
      code: '+51',
      mask: '+51 ### ### ###',
      digits: 9,
      flag: [['#d91023', 'M0 0h3v2H0z'], ['#fff', 'M1 0h1v2H1z']],
    },
  ]

  const country = shallowRef(countries[3])
  const phone = shallowRef(null)
</script>
