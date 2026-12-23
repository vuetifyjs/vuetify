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

const passwordManagerIgnoreAttrs = {
  'data-1p-ignore': '',
  'data-lpignore': 'true',
  'data-bwignore': 'true',
  'data-form-type': 'other',
  'data-protonpass-ignore': 'true',
}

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
  strengthMeter: [Boolean, Function] as PropType<boolean | PasswordScorer>,
  strengthLevels: {
    type: Array as PropType<readonly PasswordStrengthLevel[]>,
    default: () => ([{ color: 'error' }, {}, {}]),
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
    const isSuppressing = toRef(() => props.autocomplete === 'suppress')

    const { score, index, level } = usePasswordStrength({
      value: model,
      scorer: () => isFunction(props.strengthMeter) ? props.strengthMeter : scorePassword,
      levels: () => props.strengthLevels,
    })
    const { textColorClasses, textColorStyles } = useTextColor(() => level.value?.color)

    // a revealed value submitted as type="text" can end up in autofill suggestions of other inputs
    let form: HTMLFormElement | null = null
    function mask () {
      masked.value = true
    }
    function onPageshow (e: PageTransitionEvent) {
      if (e.persisted) mask()
    }
    onMounted(() => {
      form = vTextFieldRef.value?.form ?? null
      form?.addEventListener('submit', mask)
      window.addEventListener('pageshow', onPageshow)

      // VTextField forwards data-* attributes to its root, password managers read them on the input
      if (isSuppressing.value) {
        Object.entries(passwordManagerIgnoreAttrs).forEach(([name, value]) => vTextFieldRef.value?.setAttribute(name, value))
      }
    })
    onBeforeUnmount(() => {
      form?.removeEventListener('submit', mask)
      window.removeEventListener('pageshow', onPageshow)
    })

    useRender(() => {
      const textFieldProps = VTextField.filterProps(props)
      const hasMeter = !!props.strengthMeter

      const toggleNode = !props.hideToggle && (
        <VIcon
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

      const meterNode = hasMeter && (
        slots['strength-meter'] ? (
          <div class="v-password-input__meter">
            { slots['strength-meter']({ value: model.value, score: score.value, index: index.value, level: level.value }) }
          </div>
        ) : (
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
            { level.value?.text && (
              <div
                class={['v-password-input__strength-label', textColorClasses.value]}
                style={ textColorStyles.value }
              >
                { t(level.value.text) }
              </div>
            )}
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
            {
              'v-password-input--strength-meter': hasMeter,
              'v-password-input--text-masked': isSuppressing.value && masked.value,
            },
            props.class,
          ]}
          style={ props.style }
          // browsers offer saved logins on any type="password", regardless of autocomplete
          type={ masked.value && !isSuppressing.value ? 'password' : 'text' }
          hideDetails={ hasMeter && props.hideDetails === true ? 'auto' : props.hideDetails }
          autocomplete={ props.autocomplete ?? (hasMeter ? 'new-password' : 'current-password') }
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
            details: (slots.details || hasMeter) ? (...args) => (
              <>
                { slots.details?.(...args) }
                { meterNode }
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
