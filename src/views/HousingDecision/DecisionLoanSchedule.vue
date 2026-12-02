<template>
	<details class="loan-schedule" @toggle="expanded = $event.currentTarget.open">
		<summary>查看逐月还款计划</summary>
		<template v-if="expanded">
			<label>
				查看期数
				<select v-model.number="selectedYear">
					<option v-for="year in yearCount" :key="year" :value="year">
						第 {{ (year - 1) * 12 + 1 }}–{{ Math.min(year * 12, plan.length) }} 期
					</option>
				</select>
			</label>
			<table>
				<caption class="sr-only">
					每期本金、利息及还款后的剩余贷款，单位为元
				</caption>
				<thead>
					<tr>
						<th scope="col">期数</th>
						<th scope="col">偿还本金</th>
						<th scope="col">利息</th>
						<th scope="col">还后余额</th>
					</tr>
				</thead>
				<tbody>
					<template v-for="(row, index) in rows" :key="offset + index">
						<tr>
							<th scope="row">{{ offset + index + 1 }}</th>
							<td>{{ formatNumber(row.principal, 2) }}</td>
							<td>{{ formatNumber(row.interest, 2) }}</td>
							<td>{{ formatNumber(row.remaining, 2) }}</td>
						</tr>
						<tr v-if="row.extraPrincipal || row.fee">
							<td colspan="4" class="extra">
								本期含提前还本 {{ formatMoney(row.extraPrincipal) }}，另付手续费
								{{ formatMoney(row.fee) }}
							</td>
						</tr>
					</template>
				</tbody>
			</table>
			<p>金额单位为元，每期在月末还款。第 1 期为下期。</p>
		</template>
	</details>
</template>

<script setup>
	import { computed, ref, watch } from 'vue'
	import { formatMoney, formatNumber } from '@/utils/housingFormat'
	const props = defineProps({ plan: { type: Array, required: true } })
	const expanded = ref(false)
	const selectedYear = ref(1)
	const yearCount = computed(() => Math.ceil(props.plan.length / 12))
	const offset = computed(() => (selectedYear.value - 1) * 12)
	const rows = computed(() => props.plan.slice(offset.value, offset.value + 12))
	watch(yearCount, (count) => {
		selectedYear.value = Math.max(1, Math.min(count, selectedYear.value))
	})
</script>

<style scoped>
	.loan-schedule {
		margin-top: 8px;
	}
	summary,
	label {
		font-weight: 600;
		font-size: 14px;
		color: var(--buy);
	}
	summary {
		min-height: 44px;
		padding-block: 11px;
	}
	label {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	select {
		font: inherit;
		min-height: 40px;
		padding: 2px 8px;
		border: 1px solid var(--line);
		border-radius: 7px;
		background: var(--card);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 8px;
	}
	th,
	td {
		font-size: 13px;
		text-align: right;
		padding: 7px 2px;
		border-bottom: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	th:first-child,
	.extra {
		text-align: left;
	}
	p,
	.extra {
		color: var(--muted);
		font-size: 12px;
		margin-top: 8px;
	}
	@media (max-width: 380px) {
		table {
			table-layout: fixed;
		}
		th:first-child {
			width: 11%;
		}
	}
</style>
