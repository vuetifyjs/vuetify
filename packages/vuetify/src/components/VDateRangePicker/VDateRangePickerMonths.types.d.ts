// Types
import type { VDatePickerMonth, VDatePickerMonthProps } from '@/components/VDatePicker/VDatePickerMonth.types'
import type { DefaultKeysOf, VuetifyComponent } from '@/util/defineComponent.types'

export interface VDateRangePickerMonthsProps extends VDatePickerMonthProps {}

export type VDateRangePickerMonthsEmits = {
  'update:modelValue': (_value: unknown[]) => true
  'update:month': (_value: number) => true
  'update:year': (_value: number) => true
  'update:previewValue': (_value: unknown) => true
}

export declare const VDateRangePickerMonths: VuetifyComponent<
  VDateRangePickerMonthsProps,
  DefaultKeysOf<typeof VDatePickerMonth>,
  VDateRangePickerMonthsEmits
>
export type VDateRangePickerMonths = InstanceType<typeof VDateRangePickerMonths>

export {}
