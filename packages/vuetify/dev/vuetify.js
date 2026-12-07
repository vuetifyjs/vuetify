import '@mdi/font/css/materialdesignicons.css'
import '@/styles/main.sass'

import { createVuetify } from '@/framework'
// import { md3 } from '@/blueprints'
import * as directives from '@/directives'

import date from './vuetify/date'
import defaults from './vuetify/defaults'
import icons from './vuetify/icons'
import locale from './vuetify/locale'

export default createVuetify({
  // blueprint: md3,
  directives,
  ssr: !!process.env.VITE_SSR,
  date,
  defaults,
  icons,
  locale,
  theme: { defaultTheme: 'light' },
})
