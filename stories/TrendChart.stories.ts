import type { Meta, StoryObj } from '@storybook/vue3'
import TrendChart from '~/components/TrendChart.vue'

const months = (startYear: number, startMonth: number, values: number[]) =>
  values.map((amount, i) => {
    const m = ((startMonth - 1 + i) % 12) + 1
    const y = startYear + Math.floor((startMonth - 1 + i) / 12)
    return { month: `${y}-${String(m).padStart(2, '0')}`, label: `${m}月`, amount }
  })

const meta = {
  title: 'Organisms/TrendChart',
  component: TrendChart,
  parameters: { layout: 'padded' },
  args: {
    series: months(2026, 6, [68000, 82000, 74500, 91000, 75600, 72400]),
    height: 176,
    visible: 6,
  },
  decorators: [
    () => ({ template: '<div class="w-[344px] rounded-2xl border border-line bg-surface px-2 py-3"><story /></div>' }),
  ],
} satisfies Meta<typeof TrendChart>

export default meta
type Story = StoryObj<typeof meta>

/** 期間が画面幅ちょうど。スワイプできない状態 */
export const SixMonths: Story = {}

/** 12か月ぶん。横にスワイプ / ‹ › で過去へ戻れる */
export const TwelveMonths: Story = {
  args: {
    series: months(2026, 1, [52000, 48000, 61000, 58000, 66000, 68000, 82000, 74500, 91000, 75600, 72400, 20100]),
  },
}

/** 月をまたいで右肩上がり */
export const Rising: Story = {
  args: {
    series: months(2025, 12, [42000, 51000, 58000, 63000, 79000, 88000, 96000, 104000]),
  },
}

/** 1か月だけ（線は描かれないが点とラベルは出る） */
export const SingleMonth: Story = {
  args: {
    series: months(2026, 12, [20105]),
  },
}

/** 取引の無い月は 0 で埋まる */
export const WithGap: Story = {
  args: {
    series: months(2026, 6, [68000, 0, 74500, 91000, 0, 72400, 61000]),
  },
}
