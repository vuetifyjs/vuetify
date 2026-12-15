<template>
  <v-data-table
    :headers="headers"
    :items="items"
    hide-default-footer
  >
    <template v-slot:item.severity="{ value }">
      <v-chip
        :color="value >= 9 ? 'error' : 'warning'"
        :text="value.toFixed(1)"
        size="small"
        variant="flat"
        label
      ></v-chip>
    </template>
  </v-data-table>
</template>

<script setup>
  const headers = [
    { title: 'ID', value: 'id' },
    { title: 'Severity', value: 'severity', initialSortOrder: 'desc', align: 'end' },
    { title: 'Vulnerability', value: 'name' },
  ]

  const items = [
    { severity: 8.8, name: 'EternalBlue', id: '2017-0144' },
    { severity: 9.8, name: 'BlueKeep', id: '2019-0708' },
    { severity: 10, name: 'SMBGhost', id: '2020-0796' },
    { severity: 8.8, name: 'PrintNightmare', id: '2021-34527' },
  ]
</script>

<script>
  export default {
    data: () => ({
      headers: [
        { title: 'ID', value: 'id' },
        { title: 'Severity', value: 'severity', initialSortOrder: 'desc', align: 'end' },
        { title: 'Vulnerability', value: 'name' },
      ],
      items: [
        { severity: 8.8, name: 'EternalBlue', id: '2017-0144' },
        { severity: 9.8, name: 'BlueKeep', id: '2019-0708' },
        { severity: 10, name: 'SMBGhost', id: '2020-0796' },
        { severity: 8.8, name: 'PrintNightmare', id: '2021-34527' },
      ],
    }),
  }
</script>
