import type { Meta, StoryObj } from '@storybook/vue3'
import TransactionRow from '~/components/TransactionRow.vue'

const meta = {
  title: 'Molecules/TransactionRow',
  component: TransactionRow,
  args: {
    date: '2026-11-03',
    title: 'ライフ 三軒茶屋店',
    category: '食料品',
    method: '楽天カード',
    amount: -3280,
  },
} satisfies Meta<typeof TransactionRow>

export default meta
type Story = StoryObj<typeof meta>

export const Expense: Story = {}

export const Income: Story = {
  args: { date: '2026-11-25', title: '給与 11月分', category: '収入', method: 'ゆうちょ', amount: 312000 },
}

export const List: Story = {
  render: () => ({
    components: { TransactionRow },
    template: `
      <div class="rounded-2xl border border-line bg-surface px-4">
        <TransactionRow date="2026-11-25" title="給与 11月分" category="収入" method="ゆうちょ" :amount="312000" />
        <TransactionRow date="2026-11-22" title="Amazon.co.jp" category="日用品" method="楽天カード" :amount="-4920" />
        <TransactionRow date="2026-11-19" title="東急線 定期" category="交通" method="PayPay" :amount="-18760" />
        <TransactionRow date="2026-11-03" title="ライフ 三軒茶屋店" category="食料品" method="楽天カード" :amount="-3280" />
      </div>`,
  }),
}
