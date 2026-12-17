<template>
  <v-sheet class="pa-4 overflow-x-hidden" color="surface-light">
    <v-list class="overflow-visible" lines="two" segmented>
      <v-swipe
        v-for="item in items"
        :key="item.id"
        :threshold="72"
        :trigger-delay="50"
        end-color="error"
        end-icon="mdi-delete"
        start-color="success"
        start-icon="mdi-check"
        dismiss
        @swipe="remove(item)"
      >
        <v-list-item
          :prepend-icon="item.icon"
          :subtitle="item.subtitle"
          :title="item.title"
          link
        ></v-list-item>
      </v-swipe>
    </v-list>

    <div v-if="!items.length" class="text-center">
      <v-btn text="Restore" variant="tonal" @click="restore"></v-btn>
    </div>
  </v-sheet>
</template>

<script setup>
  import { ref } from 'vue'

  const notifications = [
    { id: 1, icon: 'mdi-calendar', title: 'Weekly sync moved to 3 PM', subtitle: 'Calendar' },
    { id: 2, icon: 'mdi-package-variant', title: 'Your order has shipped', subtitle: 'Arrives on Thursday' },
    { id: 3, icon: 'mdi-comment', title: 'New comment on the roadmap', subtitle: 'Mia Chen' },
    { id: 4, icon: 'mdi-shield-lock-outline', title: 'Password changed', subtitle: 'Security' },
  ]

  const items = ref([...notifications])

  function remove (item) {
    items.value = items.value.filter(v => v !== item)
  }

  function restore () {
    items.value = [...notifications]
  }
</script>

<script>
  const notifications = [
    { id: 1, icon: 'mdi-calendar', title: 'Weekly sync moved to 3 PM', subtitle: 'Calendar' },
    { id: 2, icon: 'mdi-package-variant', title: 'Your order has shipped', subtitle: 'Arrives on Thursday' },
    { id: 3, icon: 'mdi-comment', title: 'New comment on the roadmap', subtitle: 'Mia Chen' },
    { id: 4, icon: 'mdi-shield-lock-outline', title: 'Password changed', subtitle: 'Security' },
  ]

  export default {
    data: () => ({
      items: [...notifications],
    }),
    methods: {
      remove (item) {
        this.items = this.items.filter(v => v !== item)
      },
      restore () {
        this.items = [...notifications]
      },
    },
  }
</script>
