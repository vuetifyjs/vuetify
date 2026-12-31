// Types
import type { InjectionKey } from 'vue'
import type { GroupProvide } from '@/composables/group'

export const VBtnToggleSymbol: InjectionKey<GroupProvide> = Symbol.for('vuetify:v-btn-toggle')
