import { VListGroup } from '../VListGroup'
import { VListItem } from '../VListItem'
import { VList } from '../VList'

// Components
import { VBtn } from '@/components/VBtn'

// Utilities
import { render, screen } from '@test'
import { commands, userEvent } from 'vitest/browser'
import { ref } from 'vue'

describe('VListGroup', () => {
  it('supports activator slot', () => {
    render(() => (
      <VList>
        <VListGroup>
          {{ activator: props => <VListItem { ...props } title="Group" /> }}
        </VListGroup>
      </VList>
    ))

    expect(screen.getByCSS('.v-list-item-title')).toHaveTextContent('Group')
  })

  it('supports children', () => {
    render(() => (
      <VList opened={['group']}>
        <VListGroup value="group">
          {{
            activator: props => <VListItem { ...props } title="Group" />,
            default: () => (
              <>
                <VListItem title="Child 1" />
                <VListItem title="Child 2" />
              </>
            ),
          }}
        </VListGroup>
      </VList>
    ))

    expect(screen.getAllByCSS('.v-list-item-title')[0]).toHaveTextContent('Group')
  })

  it('should not remove opened when unmounted', async () => {
    const visible = ref(true)
    const opened = ref(['Users'])
    render(() => (
      <VList opened={ opened.value }>
        {
          visible.value && (
            <VListGroup value="Users">
              {{
                default: () => (
                  <>
                    <VListItem title="Foo" />
                    <VListItem title="Bar" />
                  </>
                ),
              }}
            </VListGroup>
          )
        }
      </VList>
    ))

    expect(screen.queryByRole('group')).not.toBeNull()
    expect(screen.getByCSS('.v-list-group__items')).toBeVisible()
    visible.value = false
    await commands.waitStable('.v-list')
    expect(screen.queryByRole('group')).toBeNull()
    visible.value = true
    await commands.waitStable('.v-list')
    expect(screen.queryByRole('group')).not.toBeNull()
    expect(screen.getByCSS('.v-list-group__items')).toBeVisible()
  })

  // https://github.com/vuetifyjs/vuetify/issues/20354
  it('should support programmatically expand group via open model', async () => {
    const opened = ref<string[]>([])

    render(() => (
      <>
        <VBtn onClick={ () => { opened.value.push('Users') } }>Click me</VBtn>
        <VList v-model:opened={ opened.value }>
          <VListGroup value="Users">
            {{
              activator: ({ props }) => <VListItem { ...props } title="Users" />,
              default: () => (
                <>
                  <VListItem title="Foo" />
                  <VListItem title="Bar" />
                </>
              ),
            }}
          </VListGroup>
        </VList>
      </>
    ))

    await userEvent.click(screen.getByText(/click me/i))
    await commands.waitStable('.v-list')
    expect(opened.value).toStrictEqual(['Users'])
    expect(screen.getByCSS('.v-list-group__items')).toBeVisible()
  })

  it('should correctly set v-model:opened when return-object is applied', async () => {
    const opened = ref<{}[]>([])
    const items = [
      {
        title: 'Item #1',
        newValue: 1,
        children: [
          {
            title: 'Child 1',
            newValue: 100,
          },
        ],
      },
      {
        title: 'Item #2',
        newValue: 2,
      },
      {
        title: 'Item #3',
        newValue: 3,
      },
    ]
    render(() => (
      <VList
        v-model:opened={ opened.value }
        itemValue="newValue"
        items={ items }
        returnObject
      >
      </VList>
    ))

    expect(opened.value).toStrictEqual([])

    await userEvent.click(screen.getByCSS('.v-list-group__header'))

    expect(opened.value).toStrictEqual([{
      title: 'Item #1',
      newValue: 1,
      children: [
        {
          title: 'Child 1',
          newValue: 100,
        },
      ],
    }])
  })

  it('should expand ancestor groups on mount when a child item is initially selected', async () => {
    render(() => (
      <VList selected={['leaf']}>
        <VListGroup value="parent">
          {{
            activator: ({ props }) => <VListItem { ...props } title="Parent" />,
            default: () => (
              <VListGroup value="child">
                {{
                  activator: ({ props }) => <VListItem { ...props } title="Child Group" />,
                  default: () => <VListItem value="leaf" title="Leaf" />,
                }}
              </VListGroup>
            ),
          }}
        </VListGroup>
      </VList>
    ))

    await expect.poll(() => screen.getByText('Leaf')).toBeVisible()
  })

  it('should re-expand group containing selected item when list remounts', async () => {
    const visible = ref(true)
    const selected = ref<string[]>([])

    render(() => (
      <>
        { visible.value && (
          <VList v-model:selected={ selected.value }>
            <VListGroup value="group">
              {{
                activator: ({ props }) => <VListItem { ...props } title="Group" />,
                default: () => <VListItem value="item" title="Sub Item" />,
              }}
            </VListGroup>
          </VList>
        )}
      </>
    ))

    await userEvent.click(screen.getByText('Group'))
    await expect.poll(() => screen.getByText('Sub Item')).toBeVisible()
    await userEvent.click(screen.getByText('Sub Item'))
    expect(selected.value).toStrictEqual(['item'])

    visible.value = false
    await expect.poll(() => screen.queryByText('Group')).toBeNull()

    visible.value = true
    await expect.poll(() => screen.getByText('Sub Item')).toBeVisible()
  })

  it('should expand all groups for multiple selected items while preserving pre-opened groups', async () => {
    const opened = ref(['groupC'])

    render(() => (
      <VList
        v-model:opened={ opened.value }
        selected={['a1', 'b1']}
        selectStrategy="independent"
      >
        <VListGroup value="groupA">
          {{
            activator: ({ props }) => <VListItem { ...props } title="Group A" />,
            default: () => <VListItem value="a1" title="Item A1" />,
          }}
        </VListGroup>
        <VListGroup value="groupB">
          {{
            activator: ({ props }) => <VListItem { ...props } title="Group B" />,
            default: () => <VListItem value="b1" title="Item B1" />,
          }}
        </VListGroup>
        <VListGroup value="groupC">
          {{
            activator: ({ props }) => <VListItem { ...props } title="Group C" />,
            default: () => <VListItem value="c1" title="Item C1" />,
          }}
        </VListGroup>
      </VList>
    ))

    await expect.poll(() => screen.getByText('Item A1')).toBeVisible()
    await expect.poll(() => screen.getByText('Item B1')).toBeVisible()
    await expect.poll(() => screen.getByText('Item C1')).toBeVisible()
    expect(opened.value).toEqual(expect.arrayContaining(['groupA', 'groupB', 'groupC']))
  })

  it('should expand group on mount with itemsRegistration="props" and returnObject', async () => {
    const child = { title: 'Child', value: 'child' }
    const items = [
      {
        title: 'Group',
        value: 'group',
        children: [child],
      },
    ]

    render(() => (
      <VList
        items={ items }
        selected={[child]}
        itemsRegistration="props"
        returnObject
      />
    ))

    await expect.poll(() => screen.getByText('Child')).toBeVisible()
  })

  it('should not expand group on mount when openStrategy ignores selection', async () => {
    render(() => (
      <VList selected={['item']} openStrategy="multiple">
        <VListGroup value="group">
          {{
            activator: ({ props }) => <VListItem { ...props } title="Group" />,
            default: () => <VListItem value="item" title="Sub Item" />,
          }}
        </VListGroup>
      </VList>
    ))

    await commands.waitStable('.v-list')
    expect(screen.getByCSS('.v-list-group__items')).not.toBeVisible()
  })

  it('should expand group without explicit value prop when child item is initially selected', async () => {
    render(() => (
      <VList selected={['item']}>
        <VListGroup>
          {{
            activator: ({ props }) => <VListItem { ...props } title="Group" />,
            default: () => <VListItem value="item" title="Sub Item" />,
          }}
        </VListGroup>
      </VList>
    ))

    await expect.poll(() => screen.getByText('Sub Item')).toBeVisible()
  })

  it('should not emit update:opened when initially selected item has no parent group', async () => {
    const onUpdateOpened = vi.fn()

    render(() => (
      <VList
        selected={['top']}
        opened={['group']}
        onUpdate:opened={ onUpdateOpened }
      >
        <VListItem value="top" title="Top" />
        <VListGroup value="group">
          {{
            activator: ({ props }) => <VListItem { ...props } title="Group" />,
            default: () => <VListItem value="child" title="Child" />,
          }}
        </VListGroup>
      </VList>
    ))

    await commands.waitStable('.v-list')
    expect(onUpdateOpened).not.toHaveBeenCalled()
    expect(screen.getByText('Child')).toBeVisible()
  })
})
