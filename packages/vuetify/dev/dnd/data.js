export function tasks (count = 8) {
  const names = ['Write spec', 'Review PR', 'Fix flaky test', 'Update deps', 'Plan sprint', 'Release notes', 'Triage issues', 'Refactor theme', 'Docs pass', 'A11y audit']
  return Array.from({ length: count }, (_, i) => ({ id: i + 1, title: names[i % names.length] + (i >= names.length ? ` ${Math.floor(i / names.length) + 1}` : '') }))
}

export function plants () {
  return [
    { id: 1, name: 'Fern', light: 'Low', height: 20, price: 20 },
    { id: 2, name: 'Snake Plant', light: 'Low', height: 50, price: 35 },
    { id: 3, name: 'Monstera', light: 'Medium', height: 60, price: 50 },
    { id: 4, name: 'Pothos', light: 'Low to medium', height: 40, price: 25 },
    { id: 5, name: 'ZZ Plant', light: 'Low to medium', height: 90, price: 30 },
    { id: 6, name: 'Spider Plant', light: 'Bright, indirect', height: 30, price: 15 },
    { id: 7, name: 'Air Plant', light: 'Bright, indirect', height: 15, price: 10 },
    { id: 8, name: 'Peperomia', light: 'Bright, indirect', height: 25, price: 20 },
  ]
}

export function outline () {
  return [
    { id: 1, title: 'Getting started', children: [
      { id: 2, title: 'Installation', children: [] },
      { id: 3, title: 'Browser support', children: [] },
    ] },
    { id: 4, title: 'Components', children: [
      { id: 5, title: 'Lists', children: [
        { id: 6, title: 'VList', children: [] },
        { id: 7, title: 'VTreeview', children: [] },
      ] },
      { id: 8, title: 'Tables', children: [] },
    ] },
    { id: 9, title: 'Directives', children: [] },
  ]
}

export function files () {
  return [
    { id: 'src', title: 'src', children: [
      { id: 'components', title: 'components', children: [
        { id: 'btn', title: 'VBtn.tsx' },
        { id: 'list', title: 'VList.tsx' },
      ] },
      { id: 'util', title: 'util', children: [
        { id: 'helpers', title: 'helpers.ts' },
      ] },
      { id: 'main', title: 'main.ts' },
    ] },
    { id: 'docs', title: 'docs', children: [] },
    { id: 'readme', title: 'README.md' },
    { id: 'license', title: 'LICENSE' },
  ]
}

export function depthOf (items, children = 'children') {
  return items.reduce((max, item) => Math.max(max, item[children]?.length ? 1 + depthOf(item[children], children) : 1), 0)
}
