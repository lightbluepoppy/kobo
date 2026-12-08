import type { Meta, StoryObj } from '@storybook/vue3'
import AppButton from '~/components/AppButton.vue'

const meta = {
  title: 'Atoms/AppButton',
  component: AppButton,
  args: { label: 'CSVを取り込む', variant: 'primary', size: 'md', block: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'ghost', 'quiet'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
} satisfies Meta<typeof AppButton>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {}

export const Ghost: Story = { args: { variant: 'ghost' } }

export const Quiet: Story = { args: { variant: 'quiet', label: 'あとで' } }

export const Block: Story = { args: { block: true, label: '今月の明細を開く' } }

export const Disabled: Story = { args: { disabled: true, label: '読み取り中…' } }
