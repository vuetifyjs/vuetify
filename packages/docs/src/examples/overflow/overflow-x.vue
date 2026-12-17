<template>
  <div class="overflow-hidden py-6">
    <div class="mx-auto" style="width: 300px">
      <h3 class="mt-0 mb-2">Overflow Auto</h3>
      <p class="overflow-x-auto text-no-wrap pa-3 mb-6 rounded bg-purple-lighten-5">
        This line is too long to fit and scrolls horizontally.
      </p>

      <h3 class="mt-0 mb-2">Overflow Hidden</h3>
      <p class="overflow-x-hidden text-no-wrap pa-3 mb-6 rounded bg-deep-purple-lighten-5">
        This line is too long to fit and gets clipped at the edge.
      </p>

      <h3 class="mt-0 mb-2">Overflow Visible</h3>
      <p class="overflow-x-visible text-no-wrap pa-3 mb-0 rounded bg-indigo-lighten-5">
        This line is too long to fit and spills outside the box.
      </p>
    </div>
  </div>
</template>
