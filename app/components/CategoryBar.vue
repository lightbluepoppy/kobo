<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as d3 from 'd3'

const props = withDefaults(defineProps<{
  items: { label: string; amount: number }[]
  highlight?: string
}>(), { highlight: '' })

const el = ref<HTMLDivElement | null>(null)
let ro: ResizeObserver | null = null

const ROW = 36
const LABEL = 96
const VALUE = 64

function draw() {
  if (!el.value) return
  const host = el.value
  const width = host.clientWidth || 320
  const height = ROW * props.items.length
  const max = d3.max(props.items, d => d.amount) || 1
  const barMax = Math.max(24, width - LABEL - VALUE)
  const x = d3.scaleLinear().domain([0, max]).range([0, barMax])

  const svg = d3.select(host).selectAll('svg').data([0]).join('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', `0 0 ${width} ${height}`)

  const rows = svg.selectAll<SVGGElement, { label: string; amount: number }>('g.row')
    .data(props.items, d => d.label)
    .join((enter) => {
      const g = enter.append('g').attr('class', 'row')
      g.append('text').attr('class', 'label')
      g.append('rect').attr('class', 'track').attr('rx', 4).attr('height', 8)
      g.append('rect').attr('class', 'bar').attr('rx', 4).attr('height', 8)
      g.append('text').attr('class', 'value')
      return g
    })

  rows.attr('transform', (_, i) => `translate(0,${i * ROW})`)

  rows.select<SVGTextElement>('text.label')
    .attr('x', 0).attr('y', ROW / 2 + 1)
    .attr('dominant-baseline', 'middle')
    .attr('fill', 'var(--color-ink)')
    .attr('font-size', 13)
    .text(d => d.label)

  rows.select<SVGRectElement>('rect.track')
    .attr('x', LABEL).attr('y', ROW / 2 - 4).attr('width', barMax)
    .attr('fill', 'var(--color-line)').attr('opacity', 0.55)

  rows.select<SVGRectElement>('rect.bar')
    .attr('x', LABEL).attr('y', ROW / 2 - 4)
    .attr('width', d => Math.max(3, x(d.amount)))
    .attr('fill', d => (d.label === props.highlight ? 'var(--color-vermilion)' : 'var(--color-ink)'))

  rows.select<SVGTextElement>('text.value')
    .attr('x', width).attr('y', ROW / 2 + 1)
    .attr('text-anchor', 'end')
    .attr('dominant-baseline', 'middle')
    .attr('fill', 'var(--color-muted)')
    .attr('font-size', 11)
    .attr('font-variant-numeric', 'tabular-nums')
    .text(d => formatCompact(d.amount))
}

onMounted(() => {
  draw()
  if (el.value) {
    ro = new ResizeObserver(() => draw())
    ro.observe(el.value)
  }
})
watch(() => [props.items, props.highlight], draw, { deep: true })
onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div ref="el" class="w-full" />
</template>
