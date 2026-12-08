import addonDocs from '@storybook/addon-docs'
import { definePreview } from '@storybook-vue/nuxt'

export default definePreview({
  addons: [addonDocs()],
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'paper',
      options: {
        paper: { name: 'paper', value: '#FBF8F3' },
        ink: { name: 'ink', value: '#1C1917' },
      },
    },
  },
  decorators: [
    () => ({ template: '<div style="width:344px;padding:20px;"><story /></div>' }),
  ],
})
