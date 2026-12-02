<template>
	<figure ref="figure" class="worth-chart">
		<figcaption class="chart-key">
			<span class="axis-unit">金额（{{ chart.unit }}）</span>
			<span v-for="item in seriesStyles" :key="item.key" class="series-key">
				<i :class="['swatch', item.key]" aria-hidden="true"></i>{{ item.label }}
			</span>
		</figcaption>
		<svg
			:viewBox="`0 0 ${width} ${height}`"
			role="img"
			:aria-labelledby="`${id}-title ${id}-desc`"
		>
			<title :id="`${id}-title`">每年年末的买房与租房净资产</title>
			<desc :id="`${id}-desc`">{{ description }}</desc>
			<defs>
				<linearGradient
					v-for="item in seriesStyles"
					:id="`${id}-${item.key}`"
					:key="item.key"
					x2="0"
					y2="1"
				>
					<stop
						offset="0"
						:class="item.key"
						stop-color="currentColor"
						stop-opacity="0.12"
					/>
					<stop
						offset="1"
						:class="item.key"
						stop-color="currentColor"
						stop-opacity="0.015"
					/>
				</linearGradient>
			</defs>
			<g v-for="tick in chart.ticks" :key="tick.label">
				<line
					:class="['grid-line', { baseline: tick.zero }]"
					:x1="chart.left"
					:x2="chart.right"
					:y1="tick.y"
					:y2="tick.y"
				/>
				<text :x="chart.left - 9" :y="tick.y + 4" text-anchor="end">{{ tick.label }}</text>
			</g>
			<polygon
				v-for="line in chart.lines"
				:key="line.key"
				:points="line.area"
				:fill="`url(#${id}-${line.key})`"
			/>
			<polyline
				v-for="line in chart.lines"
				:key="line.key"
				:class="['series-line', line.key]"
				:points="line.points"
			/>
			<circle
				v-for="line in chart.lines"
				:key="line.key"
				:class="['endpoint', line.key]"
				:cx="chart.lastX"
				:cy="line.lastY"
				:r="line.key === 'rent' ? 5 : 3.5"
			/>
			<text
				v-for="tick in chart.years"
				:key="tick.year"
				:x="tick.x"
				:y="height - 4"
				text-anchor="middle"
			>
				{{ tick.year }}年
			</text>
		</svg>
	</figure>
</template>

<script setup>
	import { computed, ref, useId } from 'vue'
	import { useElementSize } from '@vueuse/core'
	import { formatMoney } from '@/utils/housingFormat'

	const props = defineProps({
		series: { type: Array, required: true },
		summary: { type: String, required: true }
	})

	const seriesStyles = [
		{ key: 'buy', field: 'buyerNetWorth', label: '买房' },
		{ key: 'rent', field: 'renterNetWorth', label: '租房' }
	]
	const id = useId()
	const figure = ref(null)
	const { width: measuredWidth } = useElementSize(figure)
	const width = computed(() => Math.round(measuredWidth.value) || 560)
	const height = computed(() => (width.value < 400 ? 176 : 204))

	const description = computed(() => {
		const last = props.series[props.series.length - 1]
		return last
			? `${props.summary} 第 ${last.year} 年末，买房 ${formatMoney(last.buyerNetWorth)}，租房 ${formatMoney(last.renterNetWorth)}。`
			: props.summary
	})

	const chart = computed(() => {
		const series = props.series
		const amounts = series.flatMap((point) => [point.buyerNetWorth, point.renterNetWorth])
		const low = Math.min(0, ...amounts)
		const high = Math.max(low === 0 ? 1 : 0, ...amounts)
		const magnitude = Math.max(high, -low)
		const divisor = magnitude >= 1e8 ? 1e8 : magnitude >= 1e4 ? 1e4 : 1
		const unit = divisor === 1e8 ? '亿元' : divisor === 1e4 ? '万元' : '元'
		// 零值和不足一元的差异也需要可读的刻度。
		const roughStep = Math.max(high - low, 1) / divisor / 4
		const order = 10 ** Math.floor(Math.log10(roughStep))
		const multiple = [1, 2, 2.5, 5, 10].find((factor) => factor * order >= roughStep)
		const step = (multiple ?? 10) * order
		const firstTick = Math.floor(low / divisor / step)
		const lastTick = Math.max(firstTick + 1, Math.ceil(high / divisor / step))
		const top = 9
		const bottom = height.value - 27
		const yAt = (tick) =>
			bottom - ((tick - firstTick) / (lastTick - firstTick)) * (bottom - top)
		const ticks = Array.from({ length: lastTick - firstTick + 1 }, (_, index) => {
			const tick = firstTick + index
			return {
				label: String(Number((tick * step).toPrecision(12))),
				y: yAt(tick),
				zero: tick === 0
			}
		})

		const left = Math.max(27, 10 + Math.max(...ticks.map(({ label }) => label.length)) * 7.5)
		const right = width.value - 16
		const years = series.length
		const xOf = (year) =>
			years < 2 ? (left + right) / 2 : left + ((year - 1) / (years - 1)) * (right - left)
		const lastX = xOf(years)
		const lines = years
			? seriesStyles.map(({ key, field }) => {
					const yOf = (point) => yAt(point[field] / divisor / step)
					const points = series
						.map((point) => `${xOf(point.year)},${yOf(point)}`)
						.join(' ')
					return {
						key,
						points,
						area: `${points} ${lastX},${yAt(0)} ${xOf(1)},${yAt(0)}`,
						lastY: yOf(series[years - 1])
					}
				})
			: []

		return {
			unit,
			ticks,
			left,
			right,
			lastX,
			lines,
			years: yearTicks(years, right - left).map((year) => ({ year, x: xOf(year) }))
		}
	})

	function yearTicks(years, space) {
		if (years <= 1) return years ? [1] : []
		const minGap = (years - 1) / Math.max(1, Math.floor(space / 46))
		const step = [1, 2, 5, 10, 20, 40].find((value) => value >= minGap)
		const ticks = [1]
		for (let year = step; year < years; year += step) {
			if (year - ticks[ticks.length - 1] >= minGap && years - year >= minGap) ticks.push(year)
		}
		return [...ticks, years]
	}
</script>

<style scoped>
	.worth-chart {
		min-width: 0;
		margin: 0;
		font-variant-numeric: tabular-nums;
	}

	.chart-key,
	.series-key {
		display: flex;
		align-items: center;
	}

	.chart-key {
		flex-wrap: wrap;
		gap: 6px 16px;
		margin: 2px 0 12px;
		color: var(--muted);
		font-size: 12px;
		line-height: 1.5;
	}

	.axis-unit {
		margin-right: auto;
	}

	.series-key {
		gap: 6px;
		color: var(--ink);
	}

	.buy {
		color: var(--buy);
	}

	.rent {
		color: var(--rent);
	}

	.swatch {
		width: 17px;
		border-top: 3px solid currentColor;
	}

	.swatch.rent {
		border-top-style: dashed;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	svg text {
		fill: var(--muted);
		font-size: 11px;
	}

	.grid-line {
		stroke: var(--line);
		stroke-dasharray: 3 5;
	}

	.baseline {
		stroke-dasharray: none;
	}

	.series-line {
		fill: none;
		stroke: currentColor;
		stroke-width: 2.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.series-line.rent {
		stroke-dasharray: 6 5;
	}

	.endpoint.buy {
		fill: currentColor;
		stroke: var(--card);
		stroke-width: 1.5;
	}

	.endpoint.rent {
		fill: transparent;
		stroke: currentColor;
		stroke-width: 2;
	}
</style>
