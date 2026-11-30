<template>
  <div>
    <div class="text-body-small">Show ticks when using slider</div>

    <v-slider
      step="10"
      show-ticks
    ></v-slider>

    <div class="text-body-small">Always show ticks</div>

    <v-slider
      show-ticks="always"
      step="10"
    ></v-slider>

    <div class="text-body-small">Tick size</div>

    <v-slider
      show-ticks="always"
      step="10"
      tick-size="4"
    ></v-slider>

    <div class="text-body-small">Tick labels</div>

    <v-slider
      :max="3"
      :ticks="tickLabels"
      show-ticks="always"
      step="1"
      tick-size="4"
    ></v-slider>

    <div class="text-body-small">Tick labels with legends</div>

    <v-slider
      :max="9"
      :min="1"
      :tick-legends="tickLegends"
      :ticks="[1, 2, 3, 4, 5, 6, 7, 8, 9]"
      show-ticks="always"
      step="1"
      tick-size="4"
    ></v-slider>
  </div>
</template>

<script setup>
  const tickLabels = {
    0: 'Figs',
    1: 'Lemon',
    2: 'Pear',
    3: 'Apple',
  }

  const tickLegends = {
    1: 'Very poor',
    3: 'Fair',
    5: 'Average',
    7: 'Good',
    9: 'Excellent',
  }
</script>

<script>
  export default {
    data () {
      return {
        tickLabels: {
          0: 'Figs',
          1: 'Lemon',
          2: 'Pear',
          3: 'Apple',
        },
        tickLegends: {
          1: 'Very poor',
          3: 'Fair',
          5: 'Average',
          7: 'Good',
          9: 'Excellent',
        },
      }
    },
  }
</script>

<example-meta lang="json">
{
  "figma": "https://www.figma.com/design/5f4g4pbbBsk9TTWX4Xvlx1/PRO-v4---Official-Vuetify-4---UI-Kit---Snips?node-id=14324-18111"
}
</example-meta>
