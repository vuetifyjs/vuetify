// Styles
import './VColorInput.sass'

// Components
import { VAvatar } from '@/components/VAvatar'
import { makeVColorPickerProps, VColorPicker } from '@/components/VColorPicker/VColorPicker'
import { makeVConfirmEditProps, VConfirmEdit } from '@/components/VConfirmEdit/VConfirmEdit'
import { VMenu } from '@/components/VMenu/VMenu'
import { makeVTextFieldProps, VTextField } from '@/components/VTextField/VTextField'

// Composables
import { makeFocusProps } from '@/composables/focus'
import { useForm } from '@/composables/form'
import { forwardRefs } from '@/composables/forwardRefs'
import { useMenuActivator } from '@/composables/menuActivator'
import { closeWhenFocusLeaves, useOpenOnFocus } from '@/composables/openOnFocus'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { computed, shallowRef } from 'vue'
import { genericComponent, omit, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { VColorInputActionsSlot, VColorInputSlots } from './VColorInput.types'
import type { VColorPickerEmits, VColorPickerProps } from '@/components/VColorPicker/VColorPicker.types'
import type { VMenuEmits, VMenuProps } from '@/components/VMenu/VMenu.types'
import type { WithListeners } from '@/util/defineComponent.types'

export type { VColorInputActionsSlot, VColorInputSlots }

const availablePipLocations = ['prepend', 'prepend-inner', 'append', 'append-inner'] as const
export type PipLocation = typeof availablePipLocations[number]

export const makeVColorInputProps = propsFactory({
  hidePip: Boolean,
  colorPip: Boolean,
  menuProps: Object as PropType<WithListeners<VMenuProps, VMenuEmits>>,
  openOnFocus: Boolean,
  pipIcon: {
    type: String,
    default: '$color',
  },
  pipLocation: {
    type: String as PropType<PipLocation>,
    default: 'prepend',
    validator: (v: any) => availablePipLocations.includes(v),
  },
  pipVariant: {
    type: String as PropType<VAvatar['$props']['variant']>,
    default: 'text',
  },
  pickerProps: Object as PropType<WithListeners<VColorPickerProps, VColorPickerEmits>>,

  ...makeFocusProps(),
  ...makeVConfirmEditProps(),
  ...omit(makeVTextFieldProps(), ['hideSpinButtons']),
  ...omit(makeVColorPickerProps(), [
    'disabled',
    'readonly',
    'location',
    'height',
    'minHeight',
    'maxHeight',
  ]),
}, 'VColorInput')

export const VColorInput = genericComponent<VColorInputSlots>()({
  name: 'VColorInput',

  props: makeVColorInputProps(),

  emits: {
    'update:modelValue': (val: string) => true,
  },

  setup (props, { slots }) {
    const model = useProxiedModel(props, 'modelValue')
    const menu = shallowRef(false)
    const { menuId, ariaExpanded, ariaControls, fieldActivatorProps } = useMenuActivator(menu)
    const form = useForm(props)
    const vMenuRef = shallowRef<VMenu>()
    const vTextFieldRef = shallowRef<VTextField>()
    const isFocused = shallowRef(props.focused)

    const isInteractive = computed(() => !form.isDisabled.value && !form.isReadonly.value)

    const display = computed(() => model.value || null)

    useOpenOnFocus(menu, isFocused, () => props.openOnFocus && isInteractive.value)

    function onKeydown (e: KeyboardEvent) {
      if (e.key !== 'Enter') return

      if (!menu.value || !isFocused.value) {
        menu.value = true

        return
      }

      const target = e.target as HTMLInputElement

      model.value = target.value
    }

    function onClick (e: MouseEvent) {
      e.preventDefault()
      e.stopPropagation()

      menu.value = true
    }

    function onBlur () {
      closeWhenFocusLeaves(menu, vTextFieldRef.value?.$el, vMenuRef.value?.contentEl)
    }

    function onSave () {
      menu.value = false
    }

    function onCancel () {
      menu.value = false
    }

    useRender(() => {
      const confirmEditProps = VConfirmEdit.filterProps(props)
      const colorPickerProps = {
        ...VColorPicker.filterProps(omit(props, [
          'disabled',
          'readonly',
          'active',
          'bgColor',
          'color',
          'rounded',
          'maxWidth',
          'minWidth',
          'width',
        ])),
        disabled: form.isDisabled.value,
        readonly: form.isReadonly.value,
        ...props.pickerProps,
      }
      const textFieldProps = VTextField.filterProps(props)

      const slotWithPip = props.hidePip
        ? undefined
        : {
          [props.pipLocation]: (arg: any) => (
            <>
              <VAvatar
                class="v-color-input__pip"
                color={ props.colorPip ? model.value as string : undefined }
                variant={ props.pipVariant }
                icon={ props.pipIcon }
              />
              { slots[props.pipLocation]?.(arg) }
            </>
          ),
        }

      return (
        <VTextField
          ref={ vTextFieldRef }
          { ...textFieldProps }
          class={[
            'v-color-input',
            props.class,
          ]}
          style={ props.style }
          modelValue={ display.value }
          onKeydown={ isInteractive.value ? onKeydown : undefined }
          focused={ menu.value || isFocused.value }
          onClick:control={ !form.isDisabled.value ? onClick : undefined }
          onClick:prependInner={ !form.isDisabled.value ? onClick : undefined }
          onUpdate:focused={ event => isFocused.value = event }
          onBlur={ onBlur }
          onClick:appendInner={ !form.isDisabled.value ? onClick : undefined }
          onUpdate:modelValue={ val => {
            model.value = val
          }}
          role={ props.role ?? 'combobox' }
          aria-haspopup="dialog"
          aria-expanded={ ariaExpanded.value }
          aria-controls={ ariaControls.value }
        >
          {{
            ...slots,
            ...slotWithPip,
            default: ({ id }) => (
              <>
                <VMenu
                  id={ menuId.value }
                  ref={ vMenuRef }
                  v-model={ menu.value }
                  activator="parent"
                  minWidth="0"
                  closeOnContentClick={ false }
                  openOnClick={ false }
                  { ...props.menuProps }
                  activatorProps={{ ...fieldActivatorProps.value, ...props.menuProps?.activatorProps }}
                  contentProps={{ role: 'dialog', 'aria-labelledby': props.label || slots.label ? `${id.value}-label` : undefined, ...props.menuProps?.contentProps }}
                >
                  <VConfirmEdit
                    { ...confirmEditProps }
                    v-model={ model.value }
                    onSave={ onSave }
                    onCancel={ onCancel }
                  >
                    {{
                      default: ({ actions, model: proxyModel, save, cancel, isPristine }) => {
                        function onUpdateModel (value: string) {
                          if (!props.hideActions) {
                            proxyModel.value = value
                          } else {
                            model.value = value
                          }
                        }

                        return (
                          <VColorPicker
                            { ...colorPickerProps }
                            modelValue={ props.hideActions ? model.value : proxyModel.value }
                            onUpdate:modelValue={ value => onUpdateModel(value) }
                          >
                            {{
                              actions: !props.hideActions ? () => slots.actions?.({ save, cancel, isPristine }) ?? actions() : undefined,
                            }}
                          </VColorPicker>
                        )
                      },
                    }}
                  </VConfirmEdit>
                </VMenu>

                { slots.default?.() }
              </>
            ),
          }}
        </VTextField>
      )
    })

    return forwardRefs({}, vTextFieldRef)
  },
})

export type VColorInput = InstanceType<typeof VColorInput>
