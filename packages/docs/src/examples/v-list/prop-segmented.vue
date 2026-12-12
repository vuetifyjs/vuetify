<template>
  <v-container class="pa-4 d-flex flex-wrap justify-center align-start ga-12 bg-surface-light">
    <div class="d-flex flex-column ga-3">
      <v-list
        v-model:selected="connected"
        prepend-gap="16"
        select-strategy="independent"
        width="300"
        segmented
      >
        <v-list-subheader>Connections</v-list-subheader>

        <v-list-item
          v-for="item in connections"
          :key="item.value"
          :active="false"
          :prepend-icon="item.icon"
          :title="item.title"
          :value="item.value"
        >
          <template v-slot:append="{ isSelected, select }">
            <v-list-item-action end>
              <v-switch
                :model-value="isSelected"
                color="orange-darken-2"
                density="compact"
                inset="material"
                size="small"
                tabindex="-1"
                thumb-color="#fff"
                hide-details
                @update:model-value="select"
              ></v-switch>
            </v-list-item-action>
          </template>
        </v-list-item>
      </v-list>

      <v-list
        v-model:selected="notify"
        prepend-gap="16"
        select-strategy="independent"
        width="300"
        segmented
      >
        <v-list-subheader>Notifications</v-list-subheader>

        <v-list-item
          v-for="item in notifications"
          :key="item.value"
          :active="false"
          :prepend-icon="item.icon"
          :title="item.title"
          :value="item.value"
        >
          <template v-slot:append="{ isSelected, select }">
            <v-list-item-action end>
              <v-checkbox-btn
                :model-value="isSelected"
                color="orange-darken-2"
                tabindex="-1"
                @update:model-value="select"
              ></v-checkbox-btn>
            </v-list-item-action>
          </template>
        </v-list-item>
      </v-list>
    </div>

    <v-list
      v-model:opened="opened"
      v-model:selected="folder"
      class="mt-10"
      prepend-gap="16"
      width="300"
      mandatory
      segmented
    >
      <v-list-item
        active-color="orange-darken-2"
        prepend-icon="mdi-inbox"
        title="Inbox"
        value="inbox"
      ></v-list-item>

      <v-list-group
        v-for="group in groups"
        :key="group.title"
        :value="group.title"
      >
        <template v-slot:activator="{ props }">
          <v-list-item
            v-bind="props"
            :prepend-icon="group.icon"
            :title="group.title"
          ></v-list-item>
        </template>

        <v-list-item
          v-for="child in group.children"
          :key="child"
          :title="child"
          :value="child"
          active-color="orange-darken-2"
        ></v-list-item>
      </v-list-group>

      <v-list-item
        active-color="orange-darken-2"
        prepend-icon="mdi-delete"
        title="Trash"
        value="trash"
      ></v-list-item>
    </v-list>
  </v-container>
</template>

<script setup>
  import { ref } from 'vue'

  const connected = ref(['wifi'])
  const notify = ref(['messages'])
  const folder = ref(['inbox'])
  const opened = ref(['Labels'])

  const connections = [
    { value: 'wifi', title: 'Wi-Fi', icon: 'mdi-wifi' },
    { value: 'data', title: 'Mobile data', icon: 'mdi-signal' },
    { value: 'location', title: 'Location', icon: 'mdi-map-marker' },
  ]

  const notifications = [
    { value: 'messages', title: 'Messages', icon: 'mdi-message-text' },
    { value: 'email', title: 'Email', icon: 'mdi-email' },
    { value: 'reminders', title: 'Reminders', icon: 'mdi-bell' },
  ]

  const groups = [
    { title: 'Labels', icon: 'mdi-label', children: ['Work', 'Travel', 'Family'] },
    { title: 'Folders', icon: 'mdi-folder', children: ['Projects', 'Receipts'] },
  ]
</script>

<script>
  export default {
    data: () => ({
      connected: ['wifi'],
      notify: ['messages'],
      folder: ['inbox'],
      opened: ['Labels'],
      connections: [
        { value: 'wifi', title: 'Wi-Fi', icon: 'mdi-wifi' },
        { value: 'data', title: 'Mobile data', icon: 'mdi-signal' },
        { value: 'location', title: 'Location', icon: 'mdi-map-marker' },
      ],
      notifications: [
        { value: 'messages', title: 'Messages', icon: 'mdi-message-text' },
        { value: 'email', title: 'Email', icon: 'mdi-email' },
        { value: 'reminders', title: 'Reminders', icon: 'mdi-bell' },
      ],
      groups: [
        { title: 'Labels', icon: 'mdi-label', children: ['Work', 'Travel', 'Family'] },
        { title: 'Folders', icon: 'mdi-folder', children: ['Projects', 'Receipts'] },
      ],
    }),
  }
</script>
