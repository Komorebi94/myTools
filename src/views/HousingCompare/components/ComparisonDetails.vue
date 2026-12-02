<template>
	<div class="comparison-details">
		<div class="detail-picker">
			<label :for="selectId">{{ view.choiceLabel }}</label>
			<div class="detail-navigation">
				<button
					type="button"
					:aria-label="view.previous"
					:disabled="selectedIndex === 0"
					@click="selectedIndex--"
				>
					<HousingIcon name="chevron-down" :size="17" class="previous-icon" />
				</button>
				<select :id="selectId" v-model.number="selectedIndex">
					<option v-for="(row, index) in rows" :key="row[view.key]" :value="index">
						{{ rowTitle(row) }}{{ row.kind === 'assumed' ? '（当前假设）' : '' }}
					</option>
				</select>
				<button
					type="button"
					:aria-label="view.next"
					:disabled="selectedIndex === rows.length - 1"
					@click="selectedIndex++"
				>
					<HousingIcon name="chevron-down" :size="17" class="next-icon" />
				</button>
			</div>
			<div aria-live="polite" aria-atomic="true">
				<span class="sr-only">{{ rowTitle(selectedRow) }}</span>
				<dl class="detail-values">
					<div v-for="column in view.columns" :key="column.key">
						<dt>{{ column.label }}</dt>
						<dd :class="cellClass(selectedRow, column)">
							{{ cellText(selectedRow, column) }}
						</dd>
					</div>
				</dl>
			</div>
		</div>
		<div class="report-table" role="region" :aria-label="view.caption" tabindex="0">
			<table>
				<caption :class="{ 'sr-only': mode === 'scenario' }">
					{{
						view.caption
					}}
				</caption>
				<thead>
					<tr>
						<th scope="col">{{ view.heading }}</th>
						<th v-for="column in view.columns" :key="column.key" scope="col">
							{{ column.label }}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="row in rows"
						:key="row[view.key]"
						:class="{ 'assumed-row': row.kind === 'assumed' }"
					>
						<th scope="row">
							{{ rowTitle(row) }}
							<small v-if="row.kind === 'assumed'">当前假设</small>
						</th>
						<td
							v-for="column in view.columns"
							:key="column.key"
							:class="cellClass(row, column)"
						>
							{{ cellText(row, column) }}
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script setup>
	import { computed, ref } from 'vue'
	import { formatMoney, formatSignedMoney, formatSignedPercent } from '@/utils/housingFormat'
	import HousingIcon from './HousingIcon.vue'

	const props = defineProps({
		mode: {
			type: String,
			required: true,
			validator: (mode) => ['annual', 'scenario'].includes(mode)
		},
		rows: { type: Array, required: true }
	})

	const buyerNetWorth = { key: 'buyerNetWorth', label: '买房净资产' }
	const propertyValue = { key: 'propertyValue', label: '期末房价' }
	const advantage = { key: 'advantage', label: '买房比租房' }
	const views = {
		annual: {
			key: 'year',
			heading: '年份',
			choiceLabel: '查看年份',
			caption: '每年年末按当前期末处理方式结算。',
			previous: '上一年',
			next: '下一年',
			columns: [
				buyerNetWorth,
				{ key: 'renterNetWorth', label: '租房净资产' },
				advantage,
				propertyValue,
				{ key: 'remainingLoan', label: '剩余贷款' }
			]
		},
		scenario: {
			key: 'changeRate',
			heading: '较买入价',
			choiceLabel: '相对买入价的涨跌幅',
			caption: '不同期末房价下的净资产比较',
			previous: '上一种房价情景',
			next: '下一种房价情景',
			columns: [advantage, propertyValue, buyerNetWorth]
		}
	}
	const view = computed(() => views[props.mode])
	const selectId = computed(() => `housing-detail-${props.mode}`)
	const selectedKey = ref(null)
	const selectedIndex = computed({
		get() {
			const selected = props.rows.findIndex(
				(row) => row[view.value.key] === selectedKey.value
			)
			if (selected !== -1) return selected
			return props.mode === 'annual'
				? props.rows.length - 1
				: props.rows.findIndex((row) => row.kind === 'assumed')
		},
		set(index) {
			selectedKey.value = props.rows[index][view.value.key]
		}
	})
	const selectedRow = computed(() => props.rows[selectedIndex.value])

	function rowTitle(row) {
		return props.mode === 'annual' ? `第 ${row.year} 年` : formatSignedPercent(row.changeRate)
	}

	function cellText(row, column) {
		if (column.key === 'advantage')
			return row.leader === 'tie' ? '打平' : formatSignedMoney(row.advantage)
		return formatMoney(row[column.key])
	}

	function cellClass(row, column) {
		return column.key === 'advantage' ? `value-${row.leader}` : undefined
	}
</script>
