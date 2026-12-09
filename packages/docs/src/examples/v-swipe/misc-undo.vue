<template>
  <v-sheet class="overflow-x-hidden" color="surface-light">
    <v-layout height="440">
      <v-container class="align-self-start">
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
            @swipe="side => remove(item, side)"
          >
            <template v-slot:default="{ swipe }">
              <v-list-item
                :prepend-icon="item.icon"
                :subtitle="item.subtitle"
                :title="item.title"
                link
              >
                <template v-slot:append>
                  <v-menu>
                    <template v-slot:activator="{ props }">
                      <v-btn
                        v-bind="props"
                        color="medium-emphasis"
                        density="comfortable"
                        icon="mdi-dots-vertical"
                        variant="text"
                        @click.stop
                      ></v-btn>
                    </template>

                    <v-list density="compact">
                      <v-list-item prepend-icon="mdi-check" title="Mark as done" @click="swipe('start')"></v-list-item>
                      <v-list-item prepend-icon="mdi-delete" title="Delete" @click="swipe('end')"></v-list-item>
                    </v-list>
                  </v-menu>
                </template>
              </v-list-item>
            </template>
          </v-swipe>
        </v-list>
      </v-container>

      <v-snackbar-queue v-model="messages" total-visible="2" contained>
        <template v-slot:actions="{ item, props }">
          <v-btn
            v-if="item.onUndo"
            text="Undo"
            v-bind="props"
            @click="item.onUndo"
          ></v-btn>
        </template>
      </v-snackbar-queue>
    </v-layout>
  </v-sheet>
</template>

<script setup>
  import { ref } from 'vue'

  const items = ref([
    { id: 1, icon: 'mdi-calendar', title: 'Weekly sync moved to 3 PM', subtitle: 'Calendar' },
    { id: 2, icon: 'mdi-package-variant', title: 'Your order has shipped', subtitle: 'Arrives on Thursday' },
    { id: 3, icon: 'mdi-comment', title: 'New comment on the roadmap', subtitle: 'Mia Chen' },
    { id: 4, icon: 'mdi-shield-lock-outline', title: 'Password changed', subtitle: 'Security alerts cannot be removed', locked: true },
  ])
  const messages = ref([])

  function request (item) {
    return new Promise((resolve, reject) => setTimeout(item.locked ? reject : resolve, 1000))
  }

  function restore (item) {
    items.value = [...items.value, item].sort((a, b) => a.id - b.id)
  }

  function remove (item, side) {
    items.value = items.value.filter(v => v !== item)

    messages.value.push({
      text: side === 'start' ? 'Marking as done…' : 'Deleting…',
      promise: request(item),
      success: () => ({
        text: side === 'start' ? 'Marked as done' : 'Deleted',
        timeout: 4000,
        onUndo: () => restore(item),
      }),
      error: () => {
        restore(item)

        return {
          text: `Couldn't remove "${item.title}"`,
          color: 'error',
          timeout: 4000,
        }
      },
    })
  }
</script>

<script>
  export default {
    data: () => ({
      items: [
        { id: 1, icon: 'mdi-calendar', title: 'Weekly sync moved to 3 PM', subtitle: 'Calendar' },
        { id: 2, icon: 'mdi-package-variant', title: 'Your order has shipped', subtitle: 'Arrives on Thursday' },
        { id: 3, icon: 'mdi-comment', title: 'New comment on the roadmap', subtitle: 'Mia Chen' },
        { id: 4, icon: 'mdi-shield-lock-outline', title: 'Password changed', subtitle: 'Security alerts cannot be removed', locked: true },
      ],
      messages: [],
    }),
    methods: {
      request (item) {
        return new Promise((resolve, reject) => setTimeout(item.locked ? reject : resolve, 1000))
      },
      restore (item) {
        this.items = [...this.items, item].sort((a, b) => a.id - b.id)
      },
      remove (item, side) {
        this.items = this.items.filter(v => v !== item)

        this.messages.push({
          text: side === 'start' ? 'Marking as done…' : 'Deleting…',
          promise: this.request(item),
          success: () => ({
            text: side === 'start' ? 'Marked as done' : 'Deleted',
            timeout: 4000,
            onUndo: () => this.restore(item),
          }),
          error: () => {
            this.restore(item)

            return {
              text: `Couldn't remove "${item.title}"`,
              color: 'error',
              timeout: 4000,
            }
          },
        })
      },
    },
  }
</script>
