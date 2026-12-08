import type { Meta, StoryObj } from '@storybook/vue3'
import AppTabBar from '~/components/AppTabBar.vue'
import CategoryChip from '~/components/CategoryChip.vue'

const meta = {
  title: 'Molecules/AppTabBar',
  component: AppTabBar,
  args: {
    items: [
      { key: 'month', label: '今月' },
      { key: 'trend', label: '推移' },
      { key: 'import', label: '取り込み' },
    ],
    active: 'month',
  },
} satisfies Meta<typeof AppTabBar>

export default meta
type Story = StoryObj<typeof meta>

export const Month: Story = {}

export const Trend: Story = { args: { active: 'trend' } }

export const Chips: Story = {
  render: () => ({
    components: { CategoryChip },
    template: `
      <div class="flex flex-wrap gap-2">
        <CategoryChip label="すべて" active />
        <CategoryChip label="食料品" />
        <CategoryChip label="外食" />
        <CategoryChip label="交通" />
        <CategoryChip label="日用品" />
      </div>`,
  }),
}
