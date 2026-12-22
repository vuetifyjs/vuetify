<template>
  <v-layout>
    <v-app-bar density="compact">
      <div class="mx-auto">
        <v-btn
          v-for="group in groups"
          :key="group.name"
          :text="group.name"
          append-icon="mdi-chevron-down"
          @focus="activate($event, group)"
          @mouseenter="activate($event, group)"
          @pointerleave="delayedClose($event)"
        ></v-btn>
      </div>
    </v-app-bar>

    <v-menu
      v-model="menu"
      :activator="activator"
      :content-class="{ 'menu-move-transition': menuMoving }"
      :open-on-click="false"
      location="bottom"
      offset="4"
      viewport-margin="0"
    >
      <v-list
        class="d-flex flex-wrap pa-2"
        lines="two"
        rounded="16"
        border
        @mouseenter="onListEnter()"
        @pointerleave="delayedClose($event)"
      >
        <v-expand-x-transition group>
          <div v-for="(items, i) in columns" :key="i">
            <v-list-item
              v-for="item in items"
              :key="item.title"
              :prepend-icon="item.icon"
              :subtitle="item.subtitle"
              :title="item.title"
              min-width="260"
              prepend-gap="16"
              rounded="lg"
              link
            ></v-list-item>
          </div>
        </v-expand-x-transition>
      </v-list>
    </v-menu>

    <v-main>
      <!-- Main Content -->
    </v-main>
  </v-layout>
</template>

<script setup>
  import { ref } from 'vue'

  const menu = ref(false)
  const activator = ref()
  const columns = ref([])
  const menuMoving = ref(false)

  const groups = [
    {
      name: 'Product',
      columns: [
        [
          { title: 'Invoices', subtitle: 'Send and track payments', icon: 'mdi-file-document-outline' },
          { title: 'Subscriptions', subtitle: 'Charge on a schedule', icon: 'mdi-calendar-range' },
          { title: 'Payment links', subtitle: 'Get paid without a website', icon: 'mdi-link' },
        ],
        [
          { title: 'Reports', subtitle: 'Revenue and tax summaries', icon: 'mdi-chart-line' },
          { title: 'Customers', subtitle: 'Payment history by client', icon: 'mdi-account-multiple-outline' },
          { title: 'Exports', subtitle: 'Files for your accountant', icon: 'mdi-download' },
        ],
      ],
    },
    {
      name: 'Resources',
      columns: [
        [
          { title: 'Help center', subtitle: 'Setup guides and FAQ', icon: 'mdi-lifebuoy' },
          { title: 'API reference', subtitle: 'Endpoints and webhooks', icon: 'mdi-code-tags' },
          { title: 'Changelog', subtitle: 'Recent updates', icon: 'mdi-history' },
        ],
      ],
    },
    {
      name: 'Company',
      columns: [
        [
          { title: 'About us', subtitle: 'Team and history', icon: 'mdi-domain' },
          { title: 'Careers', subtitle: 'Open positions', icon: 'mdi-briefcase-variant-outline' },
          { title: 'Contact', subtitle: 'Sales and support', icon: 'mdi-email-outline' },
        ],
      ],
    },
  ]

  let closeTimeout = -1
  let movingTimeout = -1
  function activate ({ currentTarget, relatedTarget, type }, group) {
    // closing the menu returns focus to the button
    if (type === 'focus' && relatedTarget?.closest('.v-menu')) return

    clearTimeout(closeTimeout)

    clearTimeout(movingTimeout)
    if (menu.value) {
      menuMoving.value = true
      movingTimeout = window.setTimeout(() => menuMoving.value = false, 300)
    }

    activator.value = currentTarget
    columns.value = group.columns
    menu.value = true
  }

  function onListEnter () {
    clearTimeout(closeTimeout)
  }

  function delayedClose ({ pointerType }) {
    if (pointerType === 'touch') return

    clearTimeout(closeTimeout)
    closeTimeout = window.setTimeout(() => menu.value = false, 600)
  }
</script>

<style>
  .menu-move-transition {
    transition: 0.2s ease-out;
    transition-property: left, top;
  }
</style>

<!--
<example-meta lang="json">
{
  "figma": "https://www.figma.com/design/5f4g4pbbBsk9TTWX4Xvlx1/PRO-v4---Official-Vuetify-4---UI-Kit---Snips?node-id=13876-78548"
}
</example-meta>
-->
