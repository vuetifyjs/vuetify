<template>
  <v-container>
    <v-data-table-virtual
      :headers="headers"
      :items="items"
      :loading="loading"
      height="400"
      fixed-header
    >
      <template v-slot:tfoot>
        <tfoot>
          <tr
            v-if="cursor !== null"
            :key="items.length"
            v-intersect="{ handler: onIntersect, options: { rootMargin: '200px' } }"
          >
            <td :colspan="headers.length" class="text-center text-medium-emphasis">
              Loading more...
            </td>
          </tr>
        </tfoot>
      </template>
    </v-data-table-virtual>
  </v-container>
</template>

<script setup>
  import { shallowRef } from 'vue'

  const headers = [
    { title: 'Order', value: 'id' },
    { title: 'Customer', value: 'customer' },
    { title: 'Amount', value: 'amount', align: 'end' },
  ]

  const customers = ['James Smith', 'Mary Johnson', 'Robert Williams', 'Patricia Brown', 'John Davis', 'Linda Martinez']

  const FakeAPI = {
    fetch (cursor = 0) {
      return new Promise(resolve => {
        setTimeout(() => {
          const total = 500
          const items = Array.from({ length: Math.min(50, total - cursor) }, (_, i) => {
            const id = cursor + i + 1
            return { id, customer: customers[id % customers.length], amount: `$${(id * 37 % 1000).toFixed(2)}` }
          })
          const next = cursor + items.length
          resolve({ items, nextCursor: next < total ? next : null })
        }, 500)
      })
    },
  }

  const items = shallowRef([])
  const cursor = shallowRef(undefined)
  const loading = shallowRef(false)

  async function onIntersect (isIntersecting) {
    if (!isIntersecting || loading.value) return

    loading.value = true
    const response = await FakeAPI.fetch(cursor.value)
    items.value = [...items.value, ...response.items]
    cursor.value = response.nextCursor
    loading.value = false
  }
</script>

<script>
  const customers = ['James Smith', 'Mary Johnson', 'Robert Williams', 'Patricia Brown', 'John Davis', 'Linda Martinez']

  const FakeAPI = {
    fetch (cursor = 0) {
      return new Promise(resolve => {
        setTimeout(() => {
          const total = 500
          const items = Array.from({ length: Math.min(50, total - cursor) }, (_, i) => {
            const id = cursor + i + 1
            return { id, customer: customers[id % customers.length], amount: `$${(id * 37 % 1000).toFixed(2)}` }
          })
          const next = cursor + items.length
          resolve({ items, nextCursor: next < total ? next : null })
        }, 500)
      })
    },
  }

  export default {
    data: () => ({
      headers: [
        { title: 'Order', value: 'id' },
        { title: 'Customer', value: 'customer' },
        { title: 'Amount', value: 'amount', align: 'end' },
      ],
      items: [],
      cursor: undefined,
      loading: false,
    }),

    methods: {
      async onIntersect (isIntersecting) {
        if (!isIntersecting || this.loading) return

        this.loading = true
        const response = await FakeAPI.fetch(this.cursor)
        this.items = [...this.items, ...response.items]
        this.cursor = response.nextCursor
        this.loading = false
      },
    },
  }
</script>
