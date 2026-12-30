// Components
import { VTreeview } from '../VTreeview'

// Utilities
import { render, screen, userEvent, wait, waitAnimationFrame, waitIdle } from '@test'
import { nextTick, reactive, ref, shallowRef } from 'vue'

const items = [
  {
    id: 1,
    title: 'Vuetify Human Resources',
    children: [
      {
        id: 2,
        title: 'Core team',
        children: [
          {
            id: 201,
            title: 'John',
          },
          {
            id: 202,
            title: 'Kael',
          },
          {
            id: 203,
            title: 'Nekosaur',
            disabled: true,
          },
          {
            id: 204,
            title: 'Jacek',
          },
          {
            id: 205,
            title: 'Andrew',
          },
        ],
      },
      {
        id: 3,
        title: 'Administrators',
        children: [
          {
            id: 301,
            title: 'Mike',
          },
          {
            id: 302,
            title: 'Hunt',
          },
        ],
      },
      {
        id: 4,
        title: 'Other contributors',
      },
    ],
  },
]

describe.each([
  ['plain', 'render', items],
  ['reactive', 'render', reactive(items)],
  ['plain', 'props', items],
  ['reactive', 'props', reactive(items)],
] as const)('VTreeview with %s items and %s registration', (_, itemsRegistration, items) => {
  describe('activate', () => {
    it('single-leaf strategy', async () => {
      const activated = ref([])
      render(() => (
        <VTreeview
          v-model:activated={ activated.value }
          openAll
          items={ items }
          itemValue="id"
          activatable
          activeStrategy="single-leaf"
          itemsRegistration={ itemsRegistration }
        />
      ))

      await userEvent.click(screen.getByText(/Administrators/))
      expect(activated.value).toStrictEqual([])

      await userEvent.click(screen.getByText(/John/))
      await userEvent.click(screen.getByText(/Kael/))
      await userEvent.click(screen.getByText(/Nekosaur/))
      expect(activated.value).toStrictEqual([203])
    })

    it('leaf strategy', async () => {
      const activated = ref([])
      render(() => (
        <VTreeview
          v-model:activated={ activated.value }
          openAll
          items={ items }
          itemValue="id"
          activatable
          activeStrategy="leaf"
          itemsRegistration={ itemsRegistration }
        />
      ))

      await userEvent.click(screen.getByText(/Administrators/))
      expect(activated.value).toStrictEqual([])

      await userEvent.click(screen.getByText(/John/))
      await userEvent.click(screen.getByText(/Kael/))
      await userEvent.click(screen.getByText(/Nekosaur/))
      expect(activated.value).toStrictEqual([201, 202, 203])
    })

    it('independent strategy', async () => {
      const activated = ref([])
      render(() => (
        <VTreeview
          v-model:activated={ activated.value }
          openAll
          items={ items }
          itemValue="id"
          activatable
          activeStrategy="independent"
          itemsRegistration={ itemsRegistration }
        />
      ))

      await userEvent.click(screen.getByText(/Administrators/))
      expect(activated.value).toStrictEqual([3])

      await userEvent.click(screen.getByText(/John/))
      await userEvent.click(screen.getByText(/Kael/))
      await userEvent.click(screen.getByText(/Nekosaur/))
      expect(activated.value).toStrictEqual([3, 201, 202, 203])

      await userEvent.click(screen.getByText(/Core team/))
      expect(activated.value).toStrictEqual([3, 201, 202, 203, 2])
    })

    it('single-independent strategy', async () => {
      const activated = ref([])
      render(() => (
        <VTreeview
          v-model:activated={ activated.value }
          openAll
          items={ items }
          itemValue="id"
          activatable
          activeStrategy="single-independent"
          itemsRegistration={ itemsRegistration }
        />
      ))

      await userEvent.click(screen.getByText(/Administrators/))
      expect(activated.value).toStrictEqual([3])

      await userEvent.click(screen.getByText(/John/))
      await userEvent.click(screen.getByText(/Kael/))
      await userEvent.click(screen.getByText(/Nekosaur/))
      expect(activated.value).toStrictEqual([203])

      await userEvent.click(screen.getByText(/Core team/))
      expect(activated.value).toStrictEqual([2])
    })

    // https://github.com/vuetifyjs/vuetify/issues/20665
    it('should emit only once', async () => {
      const onActivated = vi.fn()
      render(() => (
        <VTreeview
          openAll
          items={ items }
          itemValue="id"
          activatable
          activeStrategy="independent"
          onUpdate:activated={ onActivated }
          itemsRegistration={ itemsRegistration }
        />
      ))

      await userEvent.click(screen.getByText(/John/))
      expect(onActivated).toHaveBeenCalledTimes(1)

      await userEvent.click(screen.getByText(/Human Resources/))
      expect(onActivated).toHaveBeenCalledTimes(2)
    })

    it('should apply value-comparator to initial activated', async () => {
      const caseItems = [
        {
          title: 'Group A',
          value: 'GROUP_A',
          children: [
            { title: 'Alpha', value: 'ALPHA' },
            { title: 'Beta', value: 'BETA' },
          ],
        },
      ]
      const activated = ref<string[]>(['beta'])

      render(() => (
        <VTreeview
          v-model:activated={ activated.value }
          items={ caseItems }
          activatable
          openAll
          activeStrategy="independent"
          valueComparator={ (a: string, b: string) => a.toLowerCase() === b.toLowerCase() }
          itemsRegistration={ itemsRegistration }
        />
      ))

      expect(screen.getByText('Beta').closest('.v-list-item')).toHaveClass('v-list-item--active')
      expect(screen.getByText('Alpha').closest('.v-list-item')).not.toHaveClass('v-list-item--active')
    })
  })

  describe('select', () => {
    it('single-leaf strategy', async () => {
      const selected = ref([])
      render(() => (
        <VTreeview
          v-model:selected={ selected.value }
          openAll
          items={ items }
          itemValue="id"
          selectable
          selectStrategy="single-leaf"
          itemsRegistration={ itemsRegistration }
        />
      ))

      expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(8)
      await userEvent.click(screen.getByText(/Mike/))
      await userEvent.click(screen.getByText(/Hunt/))
      expect(selected.value).toStrictEqual([302])
      await userEvent.click(screen.getByText(/contributors/))
      expect(selected.value).toStrictEqual([4])
    })

    it('leaf strategy', async () => {
      const selected = ref([])
      render(() => (
        <VTreeview
          v-model:selected={ selected.value }
          openAll
          items={ items }
          itemValue="id"
          selectable
          selectStrategy="leaf"
          itemsRegistration={ itemsRegistration }
        />
      ))

      expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(8)
      await userEvent.click(screen.getByText(/Mike/))
      await userEvent.click(screen.getByText(/Hunt/))
      expect(selected.value).toStrictEqual([301, 302])
      await userEvent.click(screen.getByText(/contributors/))
      expect(selected.value).toStrictEqual([301, 302, 4])
    })

    it('independent strategy', async () => {
      const selected = ref([])
      render(() => (
        <VTreeview
          v-model:selected={ selected.value }
          openAll
          items={ items }
          itemValue="id"
          selectable
          selectStrategy="independent"
          itemsRegistration={ itemsRegistration }
        />
      ))

      expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(11)
      await userEvent.click(screen.getByText(/Mike/))
      await userEvent.click(screen.getByText(/Hunt/))
      expect(selected.value).toStrictEqual([301, 302])
      await userEvent.click(screen.getByText(/contributors/))
      expect(selected.value).toStrictEqual([301, 302, 4])
      await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
      await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
      expect(selected.value).toStrictEqual([301, 302, 4, 2, 1])
    })

    it('single-independent strategy', async () => {
      const selected = ref([])
      render(() => (
        <VTreeview
          v-model:selected={ selected.value }
          openAll
          items={ items }
          itemValue="id"
          selectable
          selectStrategy="single-independent"
          itemsRegistration={ itemsRegistration }
        />
      ))

      expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(11)
      await userEvent.click(screen.getByText(/John/))
      await userEvent.click(screen.getByText(/Kael/))
      expect(selected.value).toStrictEqual([202])
      await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
      await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
      expect(selected.value).toStrictEqual([1])
    })

    it('classic strategy', async () => {
      const selected = ref([])
      render(() => (
        <VTreeview
          v-model:selected={ selected.value }
          openAll
          items={ items }
          itemValue="id"
          selectable
          selectStrategy="classic"
          itemsRegistration={ itemsRegistration }
        />
      ))

      expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(11)
      await userEvent.click(screen.getByText(/Mike/))
      await userEvent.click(screen.getByText(/Hunt/))
      expect(selected.value).toStrictEqual([301, 302])
      await userEvent.click(screen.getByText(/Administrators/).parentElement!.previousElementSibling!)
      expect(selected.value).toStrictEqual([])
      await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
      expect(selected.value).toStrictEqual([4, 201, 202, 203, 204, 205, 301, 302])
    })

    it('should apply value-comparator to initial selected', async () => {
      const caseItems = [
        {
          title: 'Group A',
          value: 'GROUP_A',
          children: [
            { title: 'Alpha', value: 'ALPHA' },
            { title: 'Beta', value: 'BETA' },
          ],
        },
        {
          title: 'Group B',
          value: 'GROUP_B',
          children: [
            { title: 'Gamma', value: 'GAMMA' },
            { title: 'Delta', value: 'DELTA' },
          ],
        },
      ]
      const selected = ref<string[]>(['beta', 'delta'])

      render(() => (
        <VTreeview
          v-model:selected={ selected.value }
          items={ caseItems }
          selectable
          openAll
          selectStrategy="independent"
          valueComparator={ (a: string, b: string) => a.toLowerCase() === b.toLowerCase() }
          itemsRegistration={ itemsRegistration }
        />
      ))

      const inputs = screen.getAllByCSS('.v-checkbox-btn input') as HTMLInputElement[]
      expect(inputs.filter(el => el.checked)).toHaveLength(2)
    })

    it('should update the parent when its value is 0', async () => {
      const zeroItems = [
        {
          id: 0,
          title: 'Root',
          children: [
            { id: 1, title: 'First' },
            { id: 2, title: 'Second' },
          ],
        },
      ]

      render(() => (
        <VTreeview
          items={ zeroItems }
          itemValue="id"
          selectable
          openAll
          selectStrategy="classic"
          itemsRegistration={ itemsRegistration }
        />
      ))

      const getInputs = () => screen.getAllByCSS('.v-checkbox-btn input') as HTMLInputElement[]

      await userEvent.click(screen.getByText('First'))
      await expect.poll(() => getInputs().map(el => el.indeterminate || el.checked)).toEqual([true, true, false])

      await userEvent.click(screen.getByText('Second'))
      await expect.poll(() => getInputs().map(el => el.checked)).toEqual([true, true, true])
    })
  })

  describe('open', () => {
    it('should apply value-comparator to initial opened', async () => {
      const caseItems = [
        {
          title: 'Group A',
          value: 'GROUP_A',
          children: [
            { title: 'Alpha', value: 'ALPHA' },
          ],
        },
        {
          title: 'Group B',
          value: 'GROUP_B',
          children: [
            { title: 'Beta', value: 'BETA' },
          ],
        },
      ]
      const opened = ref<string[]>(['group_b'])

      render(() => (
        <VTreeview
          v-model:opened={ opened.value }
          items={ caseItems }
          valueComparator={ (a: string, b: string) => a.toLowerCase() === b.toLowerCase() }
          itemsRegistration={ itemsRegistration }
        />
      ))

      await expect.element(screen.getByText('Beta')).toBeVisible()
    })
  })

  describe('return-object', () => {
    describe('open', () => {
      it('keeps groups open when a getter recreates their items', async () => {
        interface Item {
          id: number
          name: string
          children?: Item[]
        }

        const items = [{
          id: 1,
          name: 'Root',
          get children (): Item[] {
            return [{
              id: 2,
              name: 'Branch',
              children: [{ id: 3, name: 'Leaf' }],
            }]
          },
        }]
        const opened = ref<Item[]>([])

        render(() => (
          <VTreeview
            v-model:opened={ opened.value }
            items={ items }
            itemTitle={ item => item.name }
            itemValue="id"
            itemsRegistration={ itemsRegistration }
            returnObject
          />
        ))

        await userEvent.click(screen.getByText('Root').parentElement!.previousElementSibling!)
        await expect.element(screen.getByText('Branch')).toBeVisible()
        await userEvent.click(screen.getByText('Branch').parentElement!.previousElementSibling!)
        await expect.element(screen.getByText('Leaf')).toBeVisible()
        expect(opened.value).toMatchObject([{ id: 1, name: 'Root' }, { id: 2, name: 'Branch' }])

        await userEvent.click(screen.getByText('Branch').parentElement!.previousElementSibling!)
        expect(screen.getByText('Branch').closest('[role="treeitem"]')).toHaveAttribute('aria-expanded', 'false')
        expect(opened.value).toMatchObject([{ id: 1, name: 'Root' }])
      })

      it('matches opened groups by item-value when item-props override value', async () => {
        const items = [{
          id: 1,
          name: 'Root',
          value: 2,
          children: [{
            id: 2,
            name: 'Branch',
            value: 7,
            children: [{ id: 3, name: 'Leaf', value: 1 }],
          }],
        }]

        render(() => (
          <VTreeview
            items={ items }
            itemTitle="name"
            itemValue="id"
            itemProps
            itemsRegistration={ itemsRegistration }
            returnObject
          />
        ))

        await userEvent.click(screen.getByText('Root').parentElement!.previousElementSibling!)
        await expect.element(screen.getByText('Branch')).toBeVisible()
        await userEvent.click(screen.getByText('Branch').parentElement!.previousElementSibling!)
        await expect.element(screen.getByText('Leaf')).toBeVisible()
      })

      it('open and collapse should both work', async () => {
        render(() => (
          <VTreeview
            items={ items }
            itemValue="id"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
        await expect.element(screen.getByText(/Core/)).toBeVisible()
        await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
        // eslint-disable-next-line vitest/no-conditional-in-test
        if (itemsRegistration === 'render') {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.poll(() => screen.queryByText(/Core/)).not.toBeVisible()
        } else {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.poll(() => screen.queryByText(/Core/)).toBeNull()
        }
      })

      it('open-all should work', async () => {
        render(() => (
          <VTreeview
            openAll
            items={ items }
            itemValue="id"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        const itemEl = screen.getAllByCSS('.v-treeview-item')
        expect(itemEl).toHaveLength(11)
        itemEl.forEach(el => {
          expect(el).toBeVisible()
        })
      })

      it('should return opened object to v-model:opened', async () => {
        const opened = ref<any[]>([])
        render(() => (
          <VTreeview
            v-model:opened={ opened.value }
            items={ items }
            itemValue="id"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
        await expect.poll(() => opened.value).toEqual([
          expect.objectContaining({ id: 1 }),
        ])

        await waitAnimationFrame()
        await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
        await expect.poll(() => opened.value).toEqual([
          expect.objectContaining({ id: 1 }),
          expect.objectContaining({ id: 2 }),
        ])
      })
    })

    describe('activate', () => {
      it('single-leaf strategy', async () => {
        const activated = ref([])
        render(() => (
          <VTreeview
            v-model:activated={ activated.value }
            openAll
            items={ items }
            itemValue="id"
            activatable
            activeStrategy="single-leaf"
            returnObject
          />
        ))

        await userEvent.click(screen.getByText(/Human Resources/))
        expect(activated.value).toStrictEqual([])

        await userEvent.click(screen.getByText(/John/))
        await userEvent.click(screen.getByText(/Kael/))
        await userEvent.click(screen.getByText(/Nekosaur/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 203 }),
        ])
      })

      it('leaf strategy', async () => {
        const activated = ref([])
        render(() => (
          <VTreeview
            v-model:activated={ activated.value }
            openAll
            items={ items }
            itemValue="id"
            activatable
            activeStrategy="leaf"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await userEvent.click(screen.getByText(/Human Resources/))
        expect(activated.value).toStrictEqual([])

        await userEvent.click(screen.getByText(/John/))
        await userEvent.click(screen.getByText(/Kael/))
        await userEvent.click(screen.getByText(/Nekosaur/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 201 }),
          expect.objectContaining({ id: 202 }),
          expect.objectContaining({ id: 203 })]
        )
      })

      it('independent strategy', async () => {
        const activated = ref([])
        render(() => (
          <VTreeview
            v-model:activated={ activated.value }
            openAll
            items={ items }
            itemValue="id"
            activatable
            activeStrategy="independent"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await userEvent.click(screen.getByText(/Human Resources/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 1 }),
        ])

        await userEvent.click(screen.getByText(/Core team/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 1 }),
          expect.objectContaining({ id: 2 }),
        ])

        await userEvent.click(screen.getByText(/John/))
        await userEvent.click(screen.getByText(/Kael/))
        await userEvent.click(screen.getByText(/Nekosaur/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 1 }),
          expect.objectContaining({ id: 2 }),
          expect.objectContaining({ id: 201 }),
          expect.objectContaining({ id: 202 }),
          expect.objectContaining({ id: 203 }),
        ])
      })

      it('single-independent strategy', async () => {
        const activated = ref([])
        render(() => (
          <VTreeview
            v-model:activated={ activated.value }
            openAll
            items={ items }
            itemValue="id"
            activatable
            activeStrategy="single-independent"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await userEvent.click(screen.getByText(/Human Resources/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 1 }),
        ])

        await userEvent.click(screen.getByText(/Core team/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 2 }),
        ])

        await userEvent.click(screen.getByText(/John/))
        await userEvent.click(screen.getByText(/Kael/))
        await userEvent.click(screen.getByText(/Nekosaur/))
        expect(activated.value).toStrictEqual([
          expect.objectContaining({ id: 203 }),
        ])
      })
    })

    describe('select', () => {
      it('single-leaf strategy', async () => {
        const selected = ref([])
        render(() => (
          <VTreeview
            v-model:selected={ selected.value }
            openAll
            items={ items }
            itemValue="id"
            returnObject
            selectable
            selectStrategy="single-leaf"
            itemsRegistration={ itemsRegistration }
          />
        ))

        expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(8)
        await userEvent.click(screen.getByText(/Mike/))
        await userEvent.click(screen.getByText(/Hunt/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 302 }),
        ])
        await userEvent.click(screen.getByText(/contributors/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 4 }),
        ])
      })

      it('leaf strategy', async () => {
        const selected = ref([])
        render(() => (
          <VTreeview
            v-model:selected={ selected.value }
            openAll
            items={ items }
            itemValue="id"
            returnObject
            selectable
            selectStrategy="leaf"
            itemsRegistration={ itemsRegistration }
          />
        ))

        expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(8)
        await userEvent.click(screen.getByText(/Mike/))
        await userEvent.click(screen.getByText(/Hunt/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
        ])
        await userEvent.click(screen.getByText(/contributors/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
          expect.objectContaining({ id: 4 }),
        ])
      })

      it('independent strategy', async () => {
        const selected = ref([])
        render(() => (
          <VTreeview
            v-model:selected={ selected.value }
            openAll
            items={ items }
            itemValue="id"
            returnObject
            selectable
            selectStrategy="independent"
            itemsRegistration={ itemsRegistration }
          />
        ))

        expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(11)
        await userEvent.click(screen.getByText(/Mike/))
        await userEvent.click(screen.getByText(/Hunt/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
        ])
        await userEvent.click(screen.getByText(/contributors/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
          expect.objectContaining({ id: 4 }),
        ])
        await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
        await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
          expect.objectContaining({ id: 4 }),
          expect.objectContaining({ id: 2 }),
          expect.objectContaining({ id: 1 }),
        ])
      })

      it('single-independent strategy', async () => {
        const selected = ref([])
        render(() => (
          <VTreeview
            v-model:selected={ selected.value }
            openAll
            items={ items }
            itemValue="id"
            returnObject
            selectable
            selectStrategy="single-independent"
            itemsRegistration={ itemsRegistration }
          />
        ))

        expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(11)
        await userEvent.click(screen.getByText(/John/))
        await userEvent.click(screen.getByText(/Kael/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 202 }),
        ])
        await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
        await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 1 }),
        ])
      })

      it('classic strategy', async () => {
        const selected = ref([])
        render(() => (
          <VTreeview
            v-model:selected={ selected.value }
            openAll
            items={ items }
            itemValue="id"
            itemProps={ item => ({ disabled: item.disabled }) }
            selectable
            returnObject
            selectStrategy="classic"
            itemsRegistration={ itemsRegistration }
          />
        ))

        expect(screen.getAllByCSS('.v-checkbox-btn')).toHaveLength(11)
        await userEvent.click(screen.getByText(/Mike/))
        await userEvent.click(screen.getByText(/Hunt/))
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
        ])
        await userEvent.click(screen.getByText(/Administrators/).parentElement!.previousElementSibling!)
        expect(selected.value).toStrictEqual([])
        await userEvent.click(screen.getByText(/Vuetify/).parentElement!.previousElementSibling!)
        expect(selected.value).toStrictEqual([
          expect.objectContaining({ id: 4 }),
          expect.objectContaining({ id: 201 }),
          expect.objectContaining({ id: 202 }),
          // expect.objectContaining({ id: 203 }), // disabled
          expect.objectContaining({ id: 204 }),
          expect.objectContaining({ id: 205 }),
          expect.objectContaining({ id: 301 }),
          expect.objectContaining({ id: 302 }),
        ])
      })
    })

    describe('search', () => {
      // https://github.com/vuetifyjs/vuetify/issues/20488
      it('should filter items based on the search text and return the correct result', async () => {
        const search = shallowRef('')
        render(() => (
          <VTreeview
            search={ search.value }
            items={ items }
            itemValue="id"
            openAll
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await nextTick()
        search.value = 'j'
        await nextTick()
        expect(screen.getByText(/Vuetify/)).toBeVisible()
        expect(screen.getByText(/Core/)).toBeVisible()
        expect(screen.getByText(/John/)).toBeVisible()
        expect(screen.getByText(/Jacek/)).toBeVisible()
        expect(screen.getByText(/Andrew/)).not.toBeVisible()
        expect(screen.getByText(/Administrators/)).not.toBeVisible()
      })

      it('should expand collapsed parents of matched items', async () => {
        const search = shallowRef('')
        render(() => (
          <VTreeview
            search={ search.value }
            items={ items }
            itemValue="id"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await nextTick()

        search.value = 'John'
        await nextTick()
        expect(screen.getByText(/Vuetify/)).toBeVisible()
        expect(screen.getByText(/Core/)).toBeVisible()
        expect(screen.getByText(/John/)).toBeVisible()
      })

      it('should allow manually collapsing a branch while search is active', async () => {
        const search = shallowRef('')
        render(() => (
          <VTreeview
            search={ search.value }
            items={ items }
            itemValue="id"
            returnObject
            itemsRegistration={ itemsRegistration }
          />
        ))

        await nextTick()
        search.value = 'John'
        await nextTick()
        expect(screen.getByText(/John/)).toBeVisible()

        await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
        // registration changes are propagated with a 100ms throttle
        await wait(300)
        // eslint-disable-next-line vitest/no-conditional-in-test
        if (itemsRegistration === 'render') {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.poll(() => screen.queryByText(/John/), { timeout: 3000 }).not.toBeVisible()
        } else {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.poll(() => screen.queryByText(/John/)).toBeNull()
        }

        search.value = 'Andrew'
        await expect.poll(() => screen.queryByText(/Andrew/)).toBeVisible()
      })

      it('should reveal matches added to items while search is active', async () => {
        const liveItems = reactive([
          {
            id: 1,
            title: 'Vuetify Human Resources',
            children: [
              { id: 2, title: 'Core team', children: [{ id: 201, title: 'John' }] },
              { id: 3, title: 'Administrators', children: [{ id: 301, title: 'Mike' }] },
            ],
          },
        ])
        const search = shallowRef('')
        render(() => (
          <VTreeview
            search={ search.value }
            items={ liveItems }
            itemValue="id"
            itemsRegistration={ itemsRegistration }
          />
        ))

        await nextTick()
        search.value = 'John'
        await expect.poll(() => screen.queryByText(/John/)).toBeVisible()

        liveItems[0].children[1].children.push({ id: 302, title: 'Johnson' })
        await expect.poll(() => screen.queryByText(/Johnson/)).toBeVisible()

        // a branch the user collapsed stays closed until the search changes
        await userEvent.click(screen.getByText(/Core/).parentElement!.previousElementSibling!)
        await wait(300)
        liveItems[0].children[0].children.push({ id: 202, title: 'Johnny' })
        await wait(300)
        expect(screen.queryByText(/Johnny/)?.checkVisibility()).toBeFalsy()

        search.value = 'Johnny'
        await expect.poll(() => screen.queryByText(/Johnny/)).toBeVisible()
      })

      it('should keep user-opened branches when search is cleared', async () => {
        const opened = shallowRef<any[]>([])
        const search = shallowRef('')
        render(() => (
          <VTreeview
            v-model:opened={ opened.value }
            search={ search.value }
            items={ items }
            itemValue="id"
            itemsRegistration={ itemsRegistration }
            openOnClick
          />
        ))

        await nextTick()
        search.value = 'Human'
        await expect.poll(() => opened.value).toContain(1)

        // user opens an unrelated branch
        await userEvent.click(screen.getByText(/Administrators/))
        await waitIdle()

        search.value = 'John'
        await expect.poll(() => opened.value).toContain(2)

        search.value = ''
        await waitIdle()
        expect(opened.value).toContain(3) // user's branch survives
        expect(opened.value).not.toContain(2) // search's expansion is undone
      })

      it('should keep ancestors of a branch opened inside a search match', async () => {
        const nested = [{
          id: 1,
          title: 'Root',
          children: [
            {
              id: 2,
              title: 'Core team',
              children: [
                { id: 21, title: 'Managers', children: [{ id: 211, title: 'Alice' }] },
              ],
            },
          ],
        }]
        const opened = shallowRef<any[]>([1])
        const search = shallowRef('')
        render(() => (
          <VTreeview
            v-model:opened={ opened.value }
            search={ search.value }
            items={ nested }
            itemValue="id"
            itemsRegistration={ itemsRegistration }
            openOnClick
          />
        ))

        await nextTick()
        search.value = 'core' // reveals & opens "Core team"
        await waitIdle()

        await userEvent.click(screen.getByText(/Managers/))
        await waitIdle()

        search.value = ''
        await waitIdle()
        expect(opened.value).toEqual(expect.arrayContaining([1, 2, 21])) // whole chain kept
        expect(screen.getByText(/Alice/)).toBeVisible()
      })

      describe('when items are replaced while search is active', () => {
        const createItems = () => [
          { id: 1, title: 'Fruit', children: [{ id: 2, title: 'Apple' }] },
          { id: 3, title: 'Vegetables', children: [{ id: 4, title: 'Carrot' }] },
        ]

        async function searchAndReplaceItems () {
          const items = shallowRef(createItems())
          const opened = shallowRef<any[]>([])
          const search = shallowRef('')
          render(() => (
            <VTreeview
              v-model:opened={ opened.value }
              // inline function, matches are recalculated on every render
              customFilter={ () => true }
              search={ search.value }
              items={ items.value }
              itemValue="id"
              itemsRegistration={ itemsRegistration }
              returnObject
            />
          ))

          await nextTick()
          search.value = 'a'
          await expect.poll(() => screen.queryByText('Apple')).toBeVisible()

          items.value = createItems()
          await wait(300)
          expect(screen.getByText('Apple')).toBeVisible()
          expect(screen.getByText('Carrot')).toBeVisible()

          return { items, opened, search }
        }

        it('should close revealed groups when search is cleared', async () => {
          const { opened, search } = await searchAndReplaceItems()

          search.value = ''
          await expect.poll(() => opened.value).toEqual([])
          await expect.poll(() => screen.queryByText('Apple')?.checkVisibility()).toBeFalsy()
        })

        it('should keep manually collapsed groups closed', async () => {
          const { items } = await searchAndReplaceItems()

          await userEvent.click(screen.getByText('Fruit').parentElement!.previousElementSibling!)
          await wait(300)
          expect(screen.queryByText('Apple')?.checkVisibility()).toBeFalsy()
          expect(screen.getByText('Carrot')).toBeVisible()

          items.value = createItems()
          await wait(300)
          expect(screen.queryByText('Apple')?.checkVisibility()).toBeFalsy()
          expect(screen.getByText('Carrot')).toBeVisible()
        })
      })
    })
  })

  it('should have all items visible when open-all is applied', async () => {
    render(() => (
      <VTreeview
        openAll
        items={ items }
        itemValue="id"
        itemsRegistration={ itemsRegistration }
      />
    ))

    const itemEl = screen.getAllByCSS('.v-treeview-item')
    expect(itemEl).toHaveLength(11)
    itemEl.forEach(el => {
      expect(el).toBeVisible()
    })
  })

  it('should not re-open collapsed groups when an item is mutated with open-all', async () => {
    const data = reactive<any[]>([
      { id: 1, title: 'Qux', children: [{ id: 11, title: 'Quid' }] },
      { id: 2, title: 'Mop', children: [{ id: 21, title: 'Moon' }] },
    ])
    const opened = shallowRef<any[]>([])
    render(() => (
      <VTreeview
        v-model:opened={ opened.value }
        openAll
        items={ data }
        itemValue="id"
        itemsRegistration={ itemsRegistration }
      />
    ))

    await waitIdle()
    expect(opened.value).toEqual(expect.arrayContaining([1, 2]))

    await userEvent.click(screen.getByText('Mop').parentElement!.previousElementSibling!)
    await waitIdle()
    expect(opened.value).not.toContain(2)

    data[0].children![0].disabled = true
    await waitIdle()
    expect(opened.value).not.toContain(2) // mutation must not re-open Mop
  })

  // https://github.com/vuetifyjs/vuetify/issues/20830
  it('should return correct isOpen state in prepend slot', async () => {
    render(() => (
      <VTreeview
        items={ items }
        itemValue="id"
        openOnClick
        returnObject
        itemsRegistration={ itemsRegistration }
      >
        {{
          prepend: ({ isOpen }) => (<span class="prepend-is-open">{ `${isOpen}` }</span>),
        }}
      </VTreeview>
    ))

    await userEvent.click(screen.getByText(/Vuetify Human Resources/))
    await waitIdle()
    const itemsPrepend = screen.getAllByCSS('.v-treeview-item .v-list-item__prepend .prepend-is-open')
    expect(itemsPrepend[0]).toHaveTextContent(/^true$/)
    expect(itemsPrepend[1]).toHaveTextContent(/^false$/)

    await userEvent.click(screen.getByText(/Core team/))
    await waitIdle()
    expect(itemsPrepend[0]).toHaveTextContent(/^true$/)
    expect(itemsPrepend[1]).toHaveTextContent(/^true$/)

    await userEvent.click(screen.getByText(/Core team/))
    await waitIdle()
    expect(itemsPrepend[0]).toHaveTextContent(/^true$/)
    expect(itemsPrepend[1]).toHaveTextContent(/^false$/)

    await userEvent.click(screen.getByText(/Vuetify Human Resources/))
    await waitIdle()
    expect(itemsPrepend[0]).toHaveTextContent(/^false$/)
  })
})

describe('VTreeview with loading', () => {
  it('should respond to direct clicks on the toggle icon', async () => {
    const loadSpy = vi.fn()

    const items = ref([
      { value: 1, title: '1.root', children: [] },
      { value: 2, title: '2.another', children: [] },
    ] as any[])

    async function loadChildren (item: any) {
      loadSpy(item)
      await wait(50)
      if (item.value === 1) {
        items.value[0].children = [{ value: 3, title: '3.node', children: [] }]
      }
      if (item.value === 3) {
        items.value[0].children[0].children = [{ value: 4, title: '4.leaf' }]
      }
    }
    render(() => (
      <VTreeview
        items={ items.value }
        loadChildren={ loadChildren }
      />
    ))

    expect(screen.queryAllByText(/3.node/)).toHaveLength(0)
    expect(screen.queryAllByText(/4.leaf/)).toHaveLength(0)

    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    expect(loadSpy).toHaveBeenCalledTimes(1)
    await wait(350) // needs to fully render for the following click
    expect(screen.getByText(/3.node/)).toBeVisible()

    await userEvent.click(screen.getAllByCSS('.v-treeview-item .v-list-item-action .v-btn')[1])
    expect(loadSpy).toHaveBeenCalledTimes(2)
    await wait(200)
    expect(screen.queryByText(/4.leaf/)).toBeVisible()

    await userEvent.click(screen.getAllByCSS('.v-treeview-item .v-list-item-action .v-btn')[0])
    await expect.poll(() => screen.getByText(/3.node/)).not.toBeVisible()
    expect(screen.getByText(/4.leaf/)).not.toBeVisible()
    expect(loadSpy).toHaveBeenCalledTimes(2)
  })

  it('should respond to full item click', async () => {
    const loadSpy = vi.fn()

    const items = ref([
      { value: 1, title: '1.root', children: [] },
      { value: 2, title: '2.another', children: [] },
    ] as any[])

    async function loadChildren (item: any) {
      loadSpy(item)
      await wait(50)
      if (item.value === 1) {
        items.value[0].children = [{ value: 3, title: '3.node', children: [] }]
      }
      if (item.value === 3) {
        items.value[0].children[0].children = [{ value: 4, title: '4.leaf' }]
      }
    }
    render(() => (
      <VTreeview
        items={ items.value }
        loadChildren={ loadChildren }
        openOnClick
      />
    ))

    expect(screen.queryAllByText(/3.node/)).toHaveLength(0)
    expect(screen.queryAllByText(/4.leaf/)).toHaveLength(0)

    await userEvent.tab() // single tab selects the whole item
    await userEvent.keyboard(' ')
    expect(loadSpy).toHaveBeenCalledTimes(1)
    await wait(350) // needs to fully render for the following click
    expect(screen.getByText(/3.node/)).toBeVisible()

    await userEvent.click(screen.getByText(/3.node/))
    await nextTick()
    expect(loadSpy).toHaveBeenCalledTimes(2)
    await wait(200)
    expect(screen.queryByText(/4.leaf/)).toBeVisible()

    await userEvent.click(screen.getAllByCSS('.v-treeview-item')[0])
    await expect.poll(() => screen.getByText(/3.node/)).not.toBeVisible()
    expect(screen.getByText(/4.leaf/)).not.toBeVisible()
  })

  it('should support toggle slot', async () => {
    const loadSpy = vi.fn()

    const items = ref([
      { value: 1, title: '1.root', children: [] },
      { value: 2, title: '2.another', children: [] },
    ] as any[])

    async function loadChildren (item: any) {
      loadSpy(item)
      await wait(50)
      if (item.value === 1) {
        items.value[0].children = [{ value: 3, title: '3.node', children: [] }]
      }
      if (item.value === 3) {
        items.value[0].children[0].children = [{ value: 4, title: '4.leaf' }]
      }
    }
    render(() => (
      <VTreeview
        items={ items.value }
        loadChildren={ loadChildren }
      >
        {{
          toggle: ({ props, loading }) => loading
            ? 'loading...'
            : <div onClick={ (e: any) => props.onClick(e) } class="text-blue">[toggle]</div>,
        }}
      </VTreeview>
    ))

    expect(screen.queryAllByText(/3.node/)).toHaveLength(0)
    expect(screen.queryAllByText(/4.leaf/)).toHaveLength(0)

    await userEvent.click(screen.queryAllByText('[toggle]')[0])
    expect(loadSpy).toHaveBeenCalledTimes(1)
    await wait(350) // needs to fully render for the following click
    expect(screen.getByText(/3.node/)).toBeVisible()

    await userEvent.click(screen.queryAllByText('[toggle]')[1])
    await nextTick()
    expect(loadSpy).toHaveBeenCalledTimes(2)
    await expect.poll(() => screen.queryByText(/4.leaf/)).toBeVisible()

    await userEvent.click(screen.queryAllByText('[toggle]')[0])
    await expect.poll(() => screen.getByText(/3.node/)).not.toBeVisible()
    expect(screen.getByText(/4.leaf/)).not.toBeVisible()
  })

  it('should keep lazily loaded children visible when searching for their parent with return-object', async () => {
    const items = ref([
      {
        name: 'C:',
        path: 'C',
        children: [
          { name: 'Dir1', path: 'C/dir1', children: [] },
          { name: 'Dir2', path: 'C/dir2', children: [] },
        ],
      },
    ] as any[])

    async function loadChildren (item: any) {
      await wait(50)
      item.children = [
        { name: 'file1.txt', path: `${item.path}/file1.txt` },
        { name: 'file2.txt', path: `${item.path}/file2.txt` },
      ]
    }

    const search = shallowRef('')
    render(() => (
      <VTreeview
        items={ items.value }
        loadChildren={ loadChildren }
        search={ search.value }
        itemTitle="name"
        itemValue="path"
        openOnClick
        returnObject
      />
    ))

    // open C, then Dir1 to lazily load file1.txt / file2.txt under it
    await userEvent.click(screen.getByText(/C/))
    await userEvent.click(screen.getByText(/Dir1/))
    await expect.poll(() => screen.queryByText(/file1.txt/)).toBeVisible()
    expect(screen.getByText(/file2.txt/)).toBeVisible()

    // searching for the parent node must keep its loaded (reactive) children visible
    search.value = 'Dir1'
    await nextTick()
    expect(screen.getByText(/Dir1/)).toBeVisible()
    expect(screen.getByText(/file1.txt/)).toBeVisible()
    expect(screen.getByText(/file2.txt/)).toBeVisible()
  })
})
