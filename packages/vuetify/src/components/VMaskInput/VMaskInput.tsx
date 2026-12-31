// Styles
import './VMaskInput.sass'

// Components
import { makeVTextFieldProps, VTextField } from '@/components/VTextField/VTextField'

// Composables
import { useFocus } from '@/composables/focus'
import { forwardRefs } from '@/composables/forwardRefs'
import { useLocale } from '@/composables/locale'
import { createMask, remask, toMaskOptions } from '@/composables/mask'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { computed, nextTick, onBeforeMount, ref, shallowRef, toRef, watch } from 'vue'
import { genericComponent, omit, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { VMaskInputSlots } from './VMaskInput.types'
import type { MaskEditResult, MaskProps } from '@/composables/mask'

export type { VMaskInputSlots }

export const makeVMaskInputProps = propsFactory({
  returnMaskedValue: Boolean,
  ...omit(makeVTextFieldProps(), ['hideSpinButtons']),
  mask: [String, Object, Array, Function] as PropType<MaskProps['mask']>,
}, 'VMaskInput')

export const VMaskInput = genericComponent<VMaskInputSlots>()({
  name: 'VMaskInput',

  props: makeVMaskInputProps(),

  emits: {
    'update:modelValue': (val: string) => true,
  },

  setup (props, { slots, emit }) {
    const vTextFieldRef = ref<VTextField>()
    const { isFocused } = useFocus(props)
    const { isRtl } = useLocale()
    const mask = computed(() => props.mask ? createMask(toMaskOptions(props.mask)) : undefined)
    const returnMaskedValue = toRef(() => !!props.mask && props.returnMaskedValue)

    const model = useProxiedModel(
      props,
      'modelValue',
      undefined,
      value => mask.value ? mask.value.format(String(value ?? '')) : value,
      value => {
        if (!mask.value) return value

        const masked = mask.value.format(value ?? '')
        return returnMaskedValue.value ? masked : mask.value.unformat(masked)
      },
    )

    // what the last edit left in the field, a segment is not padded while it is typed
    const edited = shallowRef<{ value: string, template: string }>()
    const text = computed(() => {
      const value = String(model.value ?? '')
      if (!mask.value || !edited.value) return value

      const current = mask.value.resolve(edited.value.value)
      return current.template === edited.value.template && current.format(edited.value.value) === value
        ? edited.value.value
        : value
    })
    const engine = computed(() => mask.value?.resolve(text.value))
    const validationValue = toRef(() => !mask.value || returnMaskedValue.value
      ? model.value
      : mask.value.unformat(text.value)
    )

    // goes last so the developer's messages win, it has no message of its own
    const rules = toRef(() => [
      ...props.rules,
      () => !mask.value || !text.value || mask.value.isComplete(text.value),
    ])

    const hint = computed(() => {
      if (!engine.value) return ''

      const rest = engine.value.hint(text.value)

      return props.placeholder?.length === engine.value.template.length
        ? props.placeholder.slice(props.placeholder.length - rest.length)
        : rest
    })

    // a value the new mask holds differently is emitted again, the caret stays after the same places
    watch(engine, (next, previous) => {
      if (!next || !previous || next.template === previous.template) return

      const value = returnMaskedValue.value ? text.value : next.unformat(text.value)
      if (value !== model.externalValue) emit('update:modelValue', value)

      const inputElement = vTextFieldRef.value?.$el.querySelector('input') as HTMLInputElement | null
      if (!isFocused.value || !inputElement || inputElement.value === text.value) return

      const { caret } = remask(previous, next, inputElement.value, inputElement.selectionStart ?? 0)
      nextTick(() => inputElement.setSelectionRange(caret, caret))
    })

    watch(isFocused, value => {
      if (!value) edited.value = undefined
    })

    onBeforeMount(() => {
      if (props.returnMaskedValue) {
        emit('update:modelValue', model.value)
      }
    })

    function apply (inputElement: HTMLInputElement, next: MaskEditResult) {
      inputElement.value = next.value
      inputElement.setSelectionRange(next.caret, next.caret)
      edited.value = { value: next.value, template: mask.value!.resolve(next.value).template }
      model.value = next.value
    }

    function onBeforeinput (e: InputEvent) {
      const inputElement = e.target as HTMLInputElement
      // Chromium fires beforeinput on readonly inputs too
      if (!mask.value || !e.cancelable || inputElement.readOnly) return

      // Chromium does not submit the form when the line break of Enter is prevented
      if (e.inputType === 'insertLineBreak') return

      const { value } = inputElement
      const start = inputElement.selectionStart ?? 0
      const end = inputElement.selectionEnd ?? 0

      if (e.inputType.startsWith('insert')) {
        e.preventDefault()
        const inserted = e.data ?? e.dataTransfer?.getData('text/plain') ?? ''
        const next = mask.value.insert(value, start, end, inserted)

        if (next.value !== value || next.caret !== start) {
          apply(inputElement, next)
        }
      } else if (e.inputType.startsWith('delete')) {
        e.preventDefault()
        // word and line deletes take one place, a range would need the browser's idea of a word
        apply(inputElement, mask.value.erase(value, start, end, e.inputType.includes('Forward')))
      }
    }

    // WebKit submits the form without a beforeinput event
    function onKeydown (e: KeyboardEvent) {
      if (e.key !== 'Enter' || e.isComposing || !edited.value) return

      const inputElement = e.target as HTMLInputElement
      // keys of the slots bubble up to the text field
      if (inputElement !== vTextFieldRef.value?.$el.querySelector('input')) return

      // a native submit reads the field before the next render
      edited.value = undefined
      if (inputElement.value !== text.value) inputElement.value = text.value
    }

    function onCut (e: ClipboardEvent) {
      const inputElement = e.target as HTMLInputElement
      if (!mask.value || inputElement.readOnly) return

      e.preventDefault()

      const start = inputElement.selectionStart ?? 0
      const end = inputElement.selectionEnd ?? 0

      e.clipboardData?.setData('text/plain', inputElement.value.slice(start, end))
      apply(inputElement, mask.value.erase(inputElement.value, start, end, false))
    }

    function onPaste (e: ClipboardEvent) {
      const inputElement = e.target as HTMLInputElement
      if (!mask.value || inputElement.readOnly) return

      e.preventDefault()

      const start = inputElement.selectionStart ?? 0
      const end = inputElement.selectionEnd ?? 0
      const pasted = e.clipboardData?.getData('text')

      if (!pasted) return

      apply(inputElement, mask.value.insert(inputElement.value, start, end, pasted))
    }

    useRender(() => {
      const textFieldProps = VTextField.filterProps(props)
      const showHint = props.mask &&
        isFocused.value &&
        !isRtl.value &&
        !!hint.value &&
        (!!text.value || !props.placeholder)

      return (
        <VTextField
          { ...textFieldProps }
          modelValue={ mask.value ? text.value : model.value }
          onUpdate:modelValue={ (value: string) => model.value = value }
          focused={ isFocused.value }
          onUpdate:focused={ (value: boolean) => isFocused.value = value }
          ref={ vTextFieldRef }
          class={['v-mask-input', props.class]}
          style={ props.style }
          rules={ rules.value }
          validationValue={ validationValue.value }
          onCut={ onCut }
          onPaste={ onPaste }
          onBeforeinput={ onBeforeinput }
          onKeydown={ onKeydown }
        >
          {{
            ...slots,
            // a default slot that comes and goes would make the text field swap its input element
            default: props.mask ? slotProps => (
              <>
                { showHint && (
                  <div class="v-mask-input__hint" aria-hidden="true">
                    <span>{ text.value }</span>{ hint.value }
                  </div>
                )}
                { slots.default?.(slotProps) }
              </>
            ) : slots.default,
          }}
        </VTextField>
      )
    })

    return forwardRefs({}, vTextFieldRef)
  },
})

export type VMaskInput = InstanceType<typeof VMaskInput>
