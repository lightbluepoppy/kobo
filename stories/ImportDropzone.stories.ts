import type { Meta, StoryObj } from '@storybook/vue3'
import ImportDropzone from '~/components/ImportDropzone.vue'

const meta = {
  title: 'Organisms/ImportDropzone',
  component: ImportDropzone,
  args: {},
} satisfies Meta<typeof ImportDropzone>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}

export const Chosen: Story = { args: { fileName: 'moneyforward-2026-11.csv' } }

export const Busy: Story = { args: { fileName: 'moneyforward-2026-11.csv', busy: true } }
