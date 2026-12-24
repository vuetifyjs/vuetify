<template>
  <v-container class="overflow-hidden">
    <v-list class="mb-4" density="compact" border>
      <v-list-item
        v-for="post in pagePosts"
        :key="post.id"
        :title="post.title"
      ></v-list-item>
    </v-list>

    <v-pagination
      :length="length"
      :model-value="page"
      :to="openPage"
      @update:model-value="p => router.push(openPage(p))"
    ></v-pagination>
  </v-container>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRoute, useRouter } from 'vue-router'

  const route = useRoute()
  const router = useRouter()

  const perPage = 5
  const posts = Array.from({ length: 63 }, (_, i) => ({ id: i, title: `Post ${i + 1}` }))
  const length = Math.ceil(posts.length / perPage)

  // ?page=
  const page = computed(() => Number(route.query.page) || 1)
  const openPage = p => ({ query: { ...route.query, page: p }, hash: route.hash })

  // #page=
  // const page = computed(() => Number(new URLSearchParams(route.hash.slice(1)).get('page')) || 1)
  // const openPage = p => ({ query: route.query, hash: `#page=${p}` })

  // /posts/:page
  // const page = computed(() => Number(route.params.page) || 1)
  // const openPage = p => ({ name: 'posts', params: { page: p }, query: route.query })

  const pagePosts = computed(() => posts.slice((page.value - 1) * perPage, page.value * perPage))
</script>
