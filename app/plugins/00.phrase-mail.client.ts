import { captureMailReturn } from '@/features/phrases/mailReturn'

export default defineNuxtPlugin({
  name: 'phrase-mail-return',
  order: -100,
  setup() {
    captureMailReturn()
  },
})
