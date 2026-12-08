import type { Meta, StoryObj } from '@storybook/vue3'
import CategoryBar from '~/components/CategoryBar.vue'

const data = [
  { label: '食料品', amount: 24800 },
  { label: '外食', amount: 18600 },
  { label: '日用品', amount: 12400 },
  { label: '交通', amount: 9600 },
  { label: '趣味', amount: 7000 },
]

const meta = {
  title: 'Organisms/CategoryBar',
  component: CategoryBar,
  args: { items: data, highlight: '食料品' },
} satisfies Meta<typeof CategoryBar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ManyRows: Story = {
  args: {
    items: [
      ...data,
      { label: '光熱費', amount: 6400 },
      { label: '通信', amount: 5480 },
      { label: '医療', amount: 3120 },
    ],
    highlight: '',
  },
}
