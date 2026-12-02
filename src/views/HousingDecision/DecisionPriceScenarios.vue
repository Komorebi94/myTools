<template>
	<details class="price-scenarios">
		<summary>对比 {{ years }} 年后的不同房屋市值</summary>
		<table>
			<caption class="sr-only">
				不同房价下，两种方案的期末净资产差额
			</caption>
			<thead>
				<tr>
					<th scope="col">较今天</th>
					<th scope="col">期末房屋市值</th>
					<th scope="col">期末净资产差额</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="scenario in scenarios" :key="scenario.changePercent">
					<th scope="row">
						{{
							scenario.changePercent === 0
								? '持平'
								: formatSignedPercent(scenario.changePercent / 100, 0)
						}}
					</th>
					<td>{{ formatMoney(scenario.price) }}</td>
					<td>
						<template v-if="Math.abs(scenario.advantage) < 1">基本打平</template>
						<template v-else>
							{{ scenario.advantage > 0 ? '持有' : '转租' }}多
							<strong>{{ formatMoney(Math.abs(scenario.advantage)) }}</strong>
						</template>
					</td>
				</tr>
			</tbody>
		</table>
	</details>
</template>

<script setup>
	import { formatMoney, formatSignedPercent } from '@/utils/housingFormat'

	defineProps({
		scenarios: { type: Array, required: true },
		years: { type: Number, required: true }
	})
</script>

<style scoped>
	.price-scenarios {
		margin-top: 12px;
		font-size: 14px;
	}
	summary {
		padding-block: 12px;
		font-weight: 600;
		color: var(--buy);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 8px 2px;
		text-align: right;
		border-bottom: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	th {
		color: var(--muted);
		font-size: 13px;
		font-weight: 500;
	}
	th:first-child {
		text-align: left;
	}
</style>
