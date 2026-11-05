<template>
	<figure class="chart">
		<svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" aria-labelledby="nw-title nw-desc">
			<title id="nw-title">净资产随居住年数变化</title>
			<desc id="nw-desc">{{ chart.desc }}</desc>
			<g v-for="tick in chart.ticks" :key="tick.key">
				<line
					class="grid"
					:x1="PAD.left"
					:x2="WIDTH - PAD.right"
					:y1="tick.y"
					:y2="tick.y"
				/>
				<text class="axis" :x="PAD.left - 8" :y="tick.y + 4" text-anchor="end">
					{{ tick.label }}
				</text>
			</g>
			<line
				class="zero"
				:x1="PAD.left"
				:x2="WIDTH - PAD.right"
				:y1="chart.zeroY"
				:y2="chart.zeroY"
			/>
			<polyline class="line line-rent" :points="chart.rentPoints" />
			<polyline class="line line-buy" :points="chart.buyPoints" />
			<circle
				v-for="dot in chart.dots"
				:key="dot.key"
				:class="dot.className"
				:cx="dot.cx"
				:cy="dot.cy"
				r="4"
			/>
			<text
				v-for="label in chart.labels"
				:key="label.year"
				class="axis"
				:x="label.x"
				:y="HEIGHT - 8"
				text-anchor="middle"
			>
				{{ label.year }}年
			</text>
		</svg>
		<figcaption class="legend">
			<span><i class="swatch swatch-buy" /> 买房</span>
			<span><i class="swatch swatch-rent" /> 租房</span>
			<span class="legend-note">纵轴单位：万元。每一点都按该年年末离场计算。</span>
		</figcaption>
	</figure>
</template>

<script setup>
	import { computed } from 'vue'

	const WIDTH = 640
	const HEIGHT = 280
	const PAD = { left: 58, right: 14, top: 16, bottom: 32 }

	const props = defineProps({
		series: { type: Array, required: true },
		summary: { type: String, required: true }
	})

	const chart = computed(() => buildChart(props.series, props.summary))

	function buildChart(series, summary) {
		const plotW = WIDTH - PAD.left - PAD.right
		const plotH = HEIGHT - PAD.top - PAD.bottom
		const amounts = series.flatMap((point) => [point.buyerNetWorth, point.renterNetWorth])
		let min = Math.min(0, ...amounts)
		let max = Math.max(0, ...amounts)
		if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
			min = (Number.isFinite(min) ? min : 0) - 1
			max = (Number.isFinite(max) ? max : 0) + 1
		}
		const span = max - min
		min -= span * 0.06
		max += span * 0.08

		const xOf = (year) => {
			if (series.length <= 1) return PAD.left + plotW / 2
			return PAD.left + ((year - 1) / (series.length - 1)) * plotW
		}
		const yOf = (value) => PAD.top + ((max - value) / (max - min)) * plotH
		const lineOf = (key) =>
			series
				.map((point) => `${xOf(point.year).toFixed(2)},${yOf(point[key]).toFixed(2)}`)
				.join(' ')

		const ticks = Array.from({ length: 5 }, (_, index) => min + ((max - min) * index) / 4)
		const last = series[series.length - 1]
		const dots = last
			? [
					{
						key: 'rent',
						className: 'dot dot-rent',
						cx: xOf(last.year),
						cy: yOf(last.renterNetWorth)
					},
					{
						key: 'buy',
						className: 'dot dot-buy',
						cx: xOf(last.year),
						cy: yOf(last.buyerNetWorth)
					}
				]
			: []

		return {
			ticks: ticks.map((tick, index) => ({
				key: index,
				y: yOf(tick),
				label: axisLabel(tick)
			})),
			zeroY: yOf(0),
			buyPoints: lineOf('buyerNetWorth'),
			rentPoints: lineOf('renterNetWorth'),
			dots,
			labels: xLabels(series.length).map((year) => ({ year, x: xOf(year) })),
			desc: `${summary}${
				last
					? ` 第 ${last.year} 年买房 ${Math.round(last.buyerNetWorth)} 元，租房 ${Math.round(last.renterNetWorth)} 元。`
					: ''
			}`
		}
	}

	function xLabels(years) {
		if (years <= 8) return Array.from({ length: years }, (_, index) => index + 1)
		const labels = new Set([1, years])
		for (let year = 5; year < years; year += 5) labels.add(year)
		return [...labels].sort((left, right) => left - right)
	}

	function axisLabel(yuan) {
		const wan = yuan / 10000
		const digits = Math.abs(wan) >= 100 ? 0 : 1
		return wan.toFixed(digits)
	}
</script>
