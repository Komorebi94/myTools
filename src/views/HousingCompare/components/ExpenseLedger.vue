<template>
	<details class="report-fold">
		<summary>
			<HousingIcon name="list" :size="19" />
			<span>收支账单</span>
			<HousingIcon class="fold-arrow" name="chevron-down" :size="16" />
		</summary>
		<div class="report-content">
			<p>
				两种方案都从 {{ formatMoney(data.savingsUsed) }} 存款出发{{
					savingsSource
				}}。买房先支出
				{{ formatMoney(data.purchase.upfront) }}，租房先支付押金和一次性费用共
				{{ formatMoney(data.cash.deposit + data.cash.renterUpfrontFee) }}。余额按年化
				{{ formatPercent(data.input.investmentAnnualRate, 2) }} 逐月复利。
			</p>
			<div class="ledger-pair">
				<section v-for="account in accounts" :key="account.label">
					<h3 :class="account.className">{{ account.label }}</h3>
					<dl class="ledger-lines">
						<div
							v-for="row in account.rows"
							:key="row.label"
							:class="{ subtotal: row.strong }"
						>
							<dt>{{ row.label }}</dt>
							<dd>{{ formatMoney(row.value) }}</dd>
						</div>
					</dl>
				</section>
			</div>
			<p v-if="data.terminal.buyerLiquid < -1">
				买房理财账户为负时，月供和持有成本超过账户余额。超出部分按理财收益率计入机会成本。
			</p>
		</div>
	</details>
</template>

<script setup>
	import { computed } from 'vue'
	import { formatMoney, formatPercent } from '@/utils/housingFormat'
	import HousingIcon from './HousingIcon.vue'

	const props = defineProps({
		data: { type: Object, required: true }
	})
	const savingsSource = computed(() =>
		props.data.input.savings === null ? '，按购房前期现金取值' : '，按自定义存款取值'
	)
	const buyerRows = computed(() => {
		const current = props.data
		return visibleRows([
			{ label: '首付', value: current.purchase.downPayment },
			{ label: '契税等', value: current.purchase.purchaseTax, hideZero: true },
			{ label: '维修基金', value: current.purchase.maintenanceFund, hideZero: true },
			{ label: '买方中介', value: current.purchase.buyerAgent, hideZero: true },
			{ label: '其他购房费用', value: current.purchase.otherPurchaseCost, hideZero: true },
			{ label: '装修', value: current.purchase.renovationCost, hideZero: true },
			{ label: '前期合计', value: current.purchase.upfront, strong: true },
			{ label: '贷款', value: current.purchase.loanAmount, hideZero: true },
			{ label: '居住期间还款', value: current.mortgage.mortgagePaid },
			{ label: '其中利息', value: current.mortgage.interestPaid },
			{ label: '期末还欠银行', value: current.mortgage.remaining },
			{ label: '居住期间物业等', value: current.cash.ownerCostPaid, hideZero: true },
			{ label: '个税等节省', value: current.cash.buyerSaving, hideZero: true },
			{ label: '期末房价', value: current.terminal.propertyValue },
			{ label: '装修残值', value: current.renovationResidual, hideZero: true },
			{ label: '卖出成本', value: current.terminal.sellingCost, hideZero: true },
			{ label: '期末理财账户', value: current.terminal.buyerLiquid },
			{ label: '期末净资产', value: current.terminal.buyerNetWorth, strong: true }
		])
	})

	const renterRows = computed(() => {
		const current = props.data
		return visibleRows([
			{ label: '押金', value: current.cash.deposit, hideZero: true },
			{ label: '一次性费用', value: current.cash.renterUpfrontFee, hideZero: true },
			{ label: '租金合计', value: current.cash.rentPaid },
			{ label: '其他月成本', value: current.cash.renterExtraPaid, hideZero: true },
			{ label: '换租成本', value: current.cash.moveCostPaid, hideZero: true },
			{ label: '个税等节省', value: current.cash.renterSaving, hideZero: true },
			{ label: '期末退回押金', value: current.cash.deposit, hideZero: true },
			{ label: '期末理财账户', value: current.terminal.renterLiquid },
			{ label: '期末净资产', value: current.terminal.renterNetWorth, strong: true }
		])
	})

	function visibleRows(rows) {
		return rows.filter((row) => !row.hideZero || Math.abs(row.value) >= 0.5)
	}

	const accounts = computed(() => [
		{ label: '买房', className: 'value-buy', rows: buyerRows.value },
		{ label: '租房', className: 'value-rent', rows: renterRows.value }
	])
</script>
