import type { Meta, StoryObj } from '@storybook/vue3'
import MoneyText from '~/components/MoneyText.vue'

const meta = {
  title: 'Atoms/MoneyText',
  component: MoneyText,
  args: { value: 12480 },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] },
    tone: { control: 'inline-radio', options: ['auto', 'ink', 'moss', 'vermilion', 'muted'] },
  },
} satisfies Meta<typeof MoneyText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Sizes: Story = {
  render: () => ({
    components: { MoneyText },
    template: `
      <div class="flex flex-col gap-2">
        <MoneyText :value="12480" size="sm" />
        <MoneyText :value="12480" size="md" />
        <MoneyText :value="12480" size="lg" />
        <MoneyText :value="12480" size="xl" />
      </div>`,
  }),
}

export const Signed: Story = {
  render: () => ({
    components: { MoneyText },
    template: `
      <div class="flex flex-col gap-2">
        <MoneyText :value="-48200" signed size="lg" />
        <MoneyText :value="312000" signed size="lg" tone="moss" />
      </div>`,
  }),
}
