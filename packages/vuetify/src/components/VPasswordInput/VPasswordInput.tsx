// Styles
import './VPasswordInput.sass'

// Components
import { VIcon } from '@/components/VIcon'
import { VProgressLinear } from '@/components/VProgressLinear'
import { makeVTextFieldProps, VTextField } from '@/components/VTextField/VTextField'

// Composables
import { scorePassword, usePasswordStrength } from './strength'
import { useTextColor } from '@/composables/color'
import { useForm } from '@/composables/form'
import { forwardRefs } from '@/composables/forwardRefs'
import { IconValue } from '@/composables/icons'
import { useLocale } from '@/composables/locale'
import { useProxiedModel } from '@/composables/proxiedModel'

// Utilities
import { onBeforeUnmount, onMounted, ref, toRef, useId } from 'vue'
import { genericComponent, isFunction, omit, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { PasswordScorer, PasswordStrengthLevel, VPasswordInputSlots } from './VPasswordInput.types'

export type { PasswordScorer, PasswordStrengthLevel, VPasswordInputSlots }

export const makeVPasswordInputProps = propsFactory({
  hideToggle: Boolean,
  masked: {
    type: Boolean,
    default: true,
  },
  maskedIcon: {
    type: IconValue,
    default: '$eye',
  },
  unmaskedIcon: {
    type: IconValue,
    default: '$eyeOff',
  },
  strength: [Boolean, Function] as PropType<boolean | PasswordScorer>,
  strengthLevels: {
    type: Array as PropType<readonly PasswordStrengthLevel[]>,
    default: () => ([
      { text: '$vuetify.passwordInput.strength.weak', color: 'error' },
      { text: '$vuetify.passwordInput.strength.fair' },
      { text: '$vuetify.passwordInput.strength.good' },
      { text: '$vuetify.passwordInput.strength.strong' },
    ]),
  },

  ...omit(makeVTextFieldProps(), ['hideSpinButtons', 'type']),
}, 'VPasswordInput')

export const VPasswordInput = genericComponent<VPasswordInputSlots>()({
  name: 'VPasswordInput',

  props: makeVPasswordInputProps(),

  emits: {
    'update:masked': (value: boolean) => true,
    'update:modelValue': (value: string) => true,
  },

  setup (props, { slots }) {
    const { t } = useLocale()
    const { isDisabled } = useForm(props)
    const model = useProxiedModel(props, 'modelValue')
    const masked = useProxiedModel(props, 'masked')
    const vTextFieldRef = ref<VTextField>()

    const uid = useId()
    const id = toRef(() => props.id || `input-${uid}`)

    const { score, index, level } = usePasswordStrength({
      value: model,
      scorer: () => isFunction(props.strength) ? props.strength : scorePassword,
      levels: () => props.strengthLevels,
    })
    const { textColorClasses, textColorStyles } = useTextColor(() => level.value?.color)

    let form: HTMLFormElement | null = null
    function onSubmit () {
      masked.value = true
    }
    onMounted(() => {
      form = vTextFieldRef.value?.$el.closest('form')
      form?.addEventListener('submit', onSubmit)
    })
    onBeforeUnmount(() => {
      form?.removeEventListener('submit', onSubmit)
    })

    useRender(() => {
      const textFieldProps = VTextField.filterProps(props)
      const hasStrength = !!props.strength
      const levelText = level.value ? t(level.value.text) : undefined

      const toggleNode = !props.hideToggle && (
        <VIcon
          key="toggle"
          tag="button"
          type="button"
          class="v-password-input__toggle"
          icon={ masked.value ? props.maskedIcon : props.unmaskedIcon }
          disabled={ isDisabled.value }
          aria-label={ t('$vuetify.passwordInput.toggle') }
          aria-pressed={ !masked.value }
          aria-controls={ id.value }
          onClick={ () => masked.value = !masked.value }
        />
      )

      const strengthNode = hasStrength && (
        slots.strength?.({ value: model.value, score: score.value, index: index.value, level: level.value }) ?? (
          <>
            <VProgressLinear
              class="v-password-input__meter"
              modelValue={ (index.value + 1) / props.strengthLevels.length * 100 }
              color={ level.value?.color }
              chunkCount={ props.strengthLevels.length }
              chunkGap={ 4 }
              height={ 4 }
              rounded
              aria-hidden="true"
            />
            <div
              class={['v-password-input__strength', textColorClasses.value]}
              style={ textColorStyles.value }
            >
              { levelText }
            </div>
          </>
        )
      )

      return (
        <VTextField
          ref={ vTextFieldRef }
          { ...textFieldProps }
          v-model={ model.value }
          id={ id.value }
          class={[
            'v-password-input',
            { 'v-password-input--strength': hasStrength },
            props.class,
          ]}
          style={ props.style }
          type={ masked.value ? 'password' : 'text' }
          hideDetails={ hasStrength && props.hideDetails === true ? 'auto' : props.hideDetails }
          autocomplete={ props.autocomplete ?? (hasStrength ? 'new-password' : 'current-password') }
          spellcheck="false"
          autocapitalize="none"
          autocorrect="off"
        >
          {{
            ...slots,
            'append-inner': (slots['append-inner'] || toggleNode) ? (...args) => (
              <>
                { slots['append-inner']?.(...args) }
                { toggleNode }
              </>
            ) : undefined,
            details: (slots.details || hasStrength) ? (...args) => (
              <>
                { slots.details?.(...args) }
                { strengthNode }
              </>
            ) : undefined,
          }}
        </VTextField>
      )
    })

    return forwardRefs({}, vTextFieldRef)
  },
})

export type VPasswordInput = InstanceType<typeof VPasswordInput>
