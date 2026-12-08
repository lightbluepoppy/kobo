import type { Meta, StoryObj } from '@storybook/vue3'
import StatTile from '~/components/StatTile.vue'
import MoneyText from '~/components/MoneyText.vue'

const meta = {
  title: 'Molecules/StatTile',
  component: StatTile,
  args: { label: '今月の支出', hint: '先月より ¥3,200 少ない', tone: 'paper' },
  argTypes: { tone: { control: 'inline-radio', options: ['paper', 'ink'] } },
  render: (args) => ({
    components: { StatTile, MoneyText },
    setup: () => ({ args }),
    template: `<StatTile v-bind="args"><MoneyText :value="72400" size="xl" /></StatTile>`,
  }),
} satisfies Meta<typeof StatTile>

export default meta
type Story = StoryObj<typeof meta>

export const Paper: Story = {}

export const Ink: Story = { args: { tone: 'ink', label: '今月の残り', hint: '固定費を引いたあと' } }

export const Grid: Story = {
  render: () => ({
    components: { StatTile, MoneyText },
    template: `
      <div class="grid grid-cols-2 gap-3">
        <StatTile label="収入"><MoneyText :value="312000" size="md" tone="moss" /></StatTile>
        <StatTile label="支出"><MoneyText :value="72400" size="md" /></StatTile>
      </div>`,
  }),
}
