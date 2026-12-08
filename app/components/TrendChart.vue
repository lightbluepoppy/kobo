<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as d3 from 'd3'
// 本番ビルドで tree-shake されると selection.transition() が消えるため、明示的に読み込む
import 'd3-transition'

type Point = { month: string; label: string; amount: number }

const props = withDefaults(defineProps<{
  series: Point[]
  height?: number
  /** 画面に同時に見せる月数 */
  visible?: number
}>(), { height: 176, visible: 6 })

const el = ref<HTMLDivElement | null>(null)
/** 左端に見えている月の index */
const idx = ref(0)
let ro: ResizeObserver | null = null
let width = 320
let step = 60
const pad = { top: 26, right: 10, bottom: 26, left: 10 }

const maxIdx = computed(() => Math.max(0, props.series.length - props.visible))
const canSlide = computed(() => maxIdx.value > 0)

/** 年をまたぐデータのとき、年ごとに飛べるようにする */
const years = computed(() => {
  const ys: { year: string; index: number }[] = []
  props.series.forEach((p, i) => {
    const y = p.month.slice(0, 4)
    if (!ys.some(x => x.year === y)) ys.push({ year: y, index: i })
  })
  return ys
})
const currentYear = computed(() => props.series[idx.value]?.month.slice(0, 4) ?? '')
function jumpToYear(index: number) {
  idx.value = Math.min(Math.max(index, 0), maxIdx.value)
  slide()
}

const fmt = (m: string) => `${m.slice(0, 4)}年${Number(m.slice(5, 7))}月`
const rangeLabel = computed(() => {
  const a = props.series[idx.value]
  const b = props.series[Math.min(idx.value + props.visible - 1, props.series.length - 1)]
  if (!a || !b) return ''
  return a.month === b.month ? fmt(a.month) : `${fmt(a.month)} – ${fmt(b.month)}`
})

const sel = () => d3.select(el.value!).select<SVGGElement>('g.chart')
const translate = (i: number) => `translate(${-i * step},0)`

function draw(entry = false) {
  const host = el.value
  if (!host) return
  width = host.clientWidth || 320
  const h = props.height
  const n = props.series.length
  if (!n) return

  step = n > 1 ? (width - pad.left - pad.right) / Math.max(props.visible - 1, 1) : 0

  idx.value = Math.min(idx.value, maxIdx.value)

  const svg = d3.select(host).selectAll<SVGSVGElement, number>('svg').data([0]).join('svg')
    .attr('width', width).attr('height', h).attr('viewBox', `0 0 ${width} ${h}`)

  const max = d3.max(props.series, d => d.amount) || 1
  const x = (i: number) => (n === 1 ? width / 2 : pad.left + i * step)
  const y = d3.scaleLinear().domain([0, max * 1.15]).range([h - pad.bottom, pad.top])

  const area = d3.area<Point>()
    .x((_, i) => x(i))
    .y0(h - pad.bottom)
    .y1(d => y(d.amount))
    .curve(d3.curveMonotoneX)

  const line = d3.line<Point>()
    .x((_, i) => x(i))
    .y(d => y(d.amount))
    .curve(d3.curveMonotoneX)

  const defs = svg.selectAll('defs').data([0]).join('defs')
  const grad = defs.selectAll('linearGradient').data([0]).join('linearGradient')
    .attr('id', 'trend-fade').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1)
  grad.selectAll('stop').data([0, 1]).join('stop')
    .attr('offset', d => (d === 0 ? '0%' : '100%'))
    .attr('stop-color', 'var(--color-ink)')
    .attr('stop-opacity', d => (d === 0 ? 0.16 : 0))

  const g = svg.selectAll<SVGGElement, number>('g.chart').data([0]).join('g').attr('class', 'chart')

  const contentWidth = Math.max((n - 1) * step, 1)

  g.selectAll('line.grid').data([0.25, 0.5, 0.75]).join('line')
    .attr('class', 'grid')
    .attr('x1', pad.left).attr('x2', pad.left + contentWidth)
    .attr('y1', (r: number) => y(max * 1.15 * r)).attr('y2', (r: number) => y(max * 1.15 * r))
    .attr('stroke', 'var(--color-line)').attr('stroke-dasharray', '2 4')

  const a = g.selectAll<SVGPathElement, Point[]>('path.area').data([props.series]).join('path')
    .attr('class', 'area').attr('d', area).attr('fill', 'url(#trend-fade)')

  const l = g.selectAll<SVGPathElement, Point[]>('path.line').data([props.series]).join('path')
    .attr('class', 'line').attr('d', line)
    .attr('fill', 'none').attr('stroke', 'var(--color-ink)')
    .attr('stroke-width', 1.7).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round')

  g.selectAll<SVGCircleElement, Point>('circle.dot').data(props.series, d => d.month).join('circle')
    .attr('class', 'dot')
    .attr('cx', (_, i) => x(i)).attr('cy', d => y(d.amount)).attr('r', 2.4)
    .attr('fill', 'var(--color-ink)')

  g.selectAll('circle.now').data(props.series.slice(-1)).join('circle')
    .attr('class', 'now')
    .attr('cx', () => x(n - 1)).attr('cy', d => y(d.amount)).attr('r', 3.8)
    .attr('fill', 'var(--color-vermilion)')

  g.selectAll<SVGTextElement, Point>('text.xlabel').data(props.series, d => d.month).join('text')
    .attr('class', 'xlabel')
    .attr('x', (_, i) => x(i)).attr('y', h - 7)
    .attr('text-anchor', 'middle').attr('font-size', 10)
    .attr('fill', 'var(--color-faint)')
    .text(d => d.label)

  g.attr('transform', translate(idx.value))

  if (entry) {
    // 入場: 線を左から描き、面をふわっと出す
    const len = l.node()?.getTotalLength() ?? 0
    a.attr('opacity', 0).transition().duration(520).delay(180).attr('opacity', 1)
    if (len) {
      l.attr('stroke-dasharray', `${len} ${len}`).attr('stroke-dashoffset', len)
        .transition().duration(760).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0)
        .on('end', () => l.attr('stroke-dasharray', null))
    }
    g.selectAll<SVGCircleElement, Point>('circle.dot')
      .attr('r', 0)
      .transition().duration(280).delay((_, i) => 260 + i * 40).attr('r', 2.4)
    g.selectAll('circle.now')
      .attr('r', 0)
      .transition().duration(320).delay(320 + n * 40).attr('r', 3.8)
  }
}

function slide() {
  sel().transition().duration(380).ease(d3.easeCubicOut).attr('transform', translate(idx.value))
}

let startX = 0
let startIdx = 0
let dragging = false

function onDown(e: PointerEvent) {
  if (!canSlide.value) return
  dragging = true
  startX = e.clientX
  startIdx = idx.value
  sel().interrupt()
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  } catch {
    // 合成イベントでは capture できないことがある
  }
}

function onMove(e: PointerEvent) {
  if (!dragging) return
  const raw = startIdx - (e.clientX - startX) / step
  const clamped = Math.min(Math.max(raw, 0), maxIdx.value)
  sel().attr('transform', translate(clamped))
}

function onUp(e: PointerEvent) {
  if (!dragging) return
  dragging = false
  const raw = startIdx - (e.clientX - startX) / step
  idx.value = Math.min(Math.max(Math.round(raw), 0), maxIdx.value)
  slide()
}

function stepMonth(delta: number) {
  if (!canSlide.value) return
  idx.value = Math.min(Math.max(idx.value + delta, 0), maxIdx.value)
  slide()
}

onMounted(async () => {
  await nextTick()
  idx.value = maxIdx.value
  draw(true)
  if (el.value) {
    ro = new ResizeObserver(() => draw(false))
    ro.observe(el.value)
  }
})

watch(() => [props.series, props.height, props.visible], () => {
  idx.value = maxIdx.value
  draw(true)
}, { deep: true })

onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div class="relative">
    <div v-if="canSlide" class="flex items-center justify-between px-1 pb-1 text-[11px] text-faint">
      <span>{{ rangeLabel }}</span>
      <span class="flex items-center gap-2">
        <button type="button" class="px-2 text-[14px] leading-none text-muted disabled:opacity-25" :disabled="idx <= 0" aria-label="古い月へ" @click="stepMonth(-1)">‹</button>
        <span>横にスワイプ</span>
        <button type="button" class="px-2 text-[14px] leading-none text-muted disabled:opacity-25" :disabled="idx >= maxIdx" aria-label="新しい月へ" @click="stepMonth(1)">›</button>
      </span>
    </div>
    <div v-if="years.length > 2" class="mb-1 flex items-center gap-3 px-1 font-mono text-[10.5px]">
      <button
        v-for="y in years"
        :key="y.year"
        type="button"
        class="transition"
        :class="y.year === currentYear ? 'text-ink' : 'text-faint'"
        @click="jumpToYear(y.index)"
      >{{ y.year }}</button>
    </div>
    <div
      ref="el"
      class="w-full touch-pan-y select-none"
      :class="canSlide ? 'cursor-grab active:cursor-grabbing' : ''"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    />
  </div>
</template>
