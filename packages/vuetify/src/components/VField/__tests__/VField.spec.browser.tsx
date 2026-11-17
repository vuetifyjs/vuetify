// Components
import { VTextField } from '@/components/VTextField'

// Utilities
import { gridOn, showcase } from '@test'

const fieldVariants = ['filled', 'outlined', 'underlined', 'solo', 'plain'] as const
const labelVariants = ['auto', 'inline', 'fixed', 'adjacent'] as const

const stories = {
  'Label variants': gridOn(labelVariants, fieldVariants, (labelVariant, variant) => (
    <VTextField
      label={ `${labelVariant} / ${variant}` }
      labelVariant={ labelVariant }
      variant={ variant }
    />
  )),
  'Label variants with value': gridOn(labelVariants, fieldVariants, (labelVariant, variant) => (
    <VTextField
      label={ `${labelVariant} / ${variant}` }
      labelVariant={ labelVariant }
      variant={ variant }
      modelValue="Ada"
    />
  )),
  'Adjacent with label-append': (
    <VTextField
      label="Name"
      labelVariant="adjacent"
      variant="outlined"
    >
      {{
        'label-append': () => <span>*</span>,
      }}
    </VTextField>
  ),
}

describe('VField', () => {
  showcase({ stories })
})
