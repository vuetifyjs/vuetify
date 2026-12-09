// Components
import { VFileUploadKey } from './VFileUploadDropzone'
import { VFileUploadItem } from './VFileUploadItem'
import { VDefaultsProvider } from '@/components/VDefaultsProvider/VDefaultsProvider'
import { makeVListProps, VList } from '@/components/VList/VList'

// Utilities
import { createCommentVNode, inject } from 'vue'
import { getFileKey } from './fileKey'
import { genericComponent, omit, propsFactory, useRender } from '@/util'

// Types
import type { PropType } from 'vue'
import type { VFileUploadListSlots } from './VFileUploadList.types'

export type { VFileUploadListSlots }

export const makeVFileUploadListProps = propsFactory({
  clearable: Boolean,
  showSize: Boolean,
  files: Array as PropType<File[]>,

  ...omit(makeVListProps({
    border: false,
    elevation: 0,
    lines: false as const,
  }), ['segmented']),
}, 'VFileUploadList')

export const VFileUploadList = genericComponent<VFileUploadListSlots>()({
  name: 'VFileUploadList',

  props: makeVFileUploadListProps(),

  setup (props, { slots }) {
    const context = inject(VFileUploadKey, null)

    useRender(() => {
      const files = props.files ?? context?.files.value ?? []
      const disabled = context?.disabled.value ?? props.disabled
      const readonly = context?.readonly.value ?? false
      const listProps = VList.filterProps(props)

      if (!slots.default && !files.length) return createCommentVNode()

      return (
        <VList
          { ...listProps }
          segmented={ false }
          disabled={ disabled }
          class={[
            'v-file-upload-list',
            props.class,
          ]}
          style={ props.style }
          bgColor="transparent"
        >
          { slots.default?.({ files, onClickRemove: (i: number) => context?.onClickRemove(i) }) ?? files.map((file, index) => {
            const key = getFileKey(file)
            const slotProps = {
              file,
              props: {
                'onClick:remove': () => context?.onClickRemove(index),
              },
            }

            return (
              <VDefaultsProvider
                key={ key }
                defaults={{
                  VFileUploadItem: {
                    file,
                    clearable: props.clearable && !readonly,
                    disabled,
                    showSize: props.showSize,
                    variant: 'flat',
                  },
                }}
              >
                { slots.item?.(slotProps) ?? (
                  <VFileUploadItem
                    key={ key }
                    onClick:remove={ () => context?.onClickRemove(index) }
                  />
                )}
              </VDefaultsProvider>
            )
          })}
        </VList>
      )
    })
  },
})

export type VFileUploadList = InstanceType<typeof VFileUploadList>
