<template>
  <v-card>
    <v-layout>
      <v-navigation-drawer
        :expanded="expanded"
        expand-on-hover
        permanent
        rail
        @focusin="onFocusin"
        @focusout="onFocusout"
        @update:expanded="hovered = $event"
      >
        <v-list v-model:opened="opened" density="compact" nav>
          <v-list-item prepend-icon="mdi-view-dashboard" title="Dashboard" value="dashboard"></v-list-item>

          <v-list-group value="Users">
            <template v-slot:activator="{ props }">
              <v-list-item
                v-bind="props"
                prepend-icon="mdi-account-circle"
                title="Users"
              ></v-list-item>
            </template>

            <v-list-item
              v-for="([title, icon], i) in users"
              :key="i"
              :prepend-icon="icon"
              :title="title"
              :value="title"
            ></v-list-item>
          </v-list-group>

          <v-list-item prepend-icon="mdi-cog" title="Settings" value="settings"></v-list-item>
        </v-list>
      </v-navigation-drawer>

      <v-main style="height: 300px"></v-main>
    </v-layout>
  </v-card>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const hovered = ref(false)
  const focused = ref(false)
  const expanded = computed(() => hovered.value || focused.value)

  const expandedGroups = ref([])
  const opened = computed({
    get: () => expanded.value ? expandedGroups.value : [],
    set: value => {
      expandedGroups.value = value
    },
  })

  // Expand for keyboard users too, but not when an item is clicked with the mouse
  function onFocusin (event) {
    focused.value = event.target.matches(':focus-visible')
  }

  function onFocusout (event) {
    if (!event.currentTarget.contains(event.relatedTarget)) focused.value = false
  }

  const users = [
    ['Management', 'mdi-account-multiple-outline'],
    ['Roles', 'mdi-shield-account-outline'],
    ['Invitations', 'mdi-email-outline'],
  ]
</script>

<script>
  export default {
    data: () => ({
      hovered: false,
      focused: false,
      expandedGroups: [],
      users: [
        ['Management', 'mdi-account-multiple-outline'],
        ['Roles', 'mdi-shield-account-outline'],
        ['Invitations', 'mdi-email-outline'],
      ],
    }),

    computed: {
      expanded () {
        return this.hovered || this.focused
      },
      opened: {
        get () {
          return this.expanded ? this.expandedGroups : []
        },
        set (value) {
          this.expandedGroups = value
        },
      },
    },

    methods: {
      // Expand for keyboard users too, but not when an item is clicked with the mouse
      onFocusin (event) {
        this.focused = event.target.matches(':focus-visible')
      },
      onFocusout (event) {
        if (!event.currentTarget.contains(event.relatedTarget)) this.focused = false
      },
    },
  }
</script>
