<template>
	<section class="housing-report" aria-label="比较详情">
		<section class="report-card" aria-labelledby="trend-title">
			<div class="report-head">
				<h2 id="trend-title"><HousingIcon name="chart" :size="21" />净资产走势</h2>
				<span class="chart-period">
					{{ data.input.years === 1 ? '第 1 年' : `第 1 至 ${data.input.years} 年` }}
				</span>
			</div>
			<NetWorthChart :series="data.series" :summary="data.summary" />
			<p class="trend-reading"><HousingIcon name="trend" :size="16" />{{ data.summary }}</p>
			<details class="inline-fold">
				<summary>
					查看年度明细
					<HousingIcon class="fold-arrow" name="chevron-down" :size="15" />
				</summary>
				<ComparisonDetails mode="annual" :rows="data.series" />
			</details>
		</section>

		<div class="report-pair">
			<section class="report-card">
				<div class="report-head">
					<h2><HousingIcon name="scale" :size="20" />打平房价</h2>
				</div>
				<template v-if="data.breakEven && !data.breakEven.buyerWinsAtZero">
					<p class="break-even-value">{{ formatMoney(data.breakEven.propertyValue) }}</p>
					<p class="break-even-caption">
						第 {{ data.input.years }} 年两种方案净资产相等时的房价
					</p>
					<dl class="report-stat">
						<div>
							<dt>买入房价</dt>
							<dd>{{ formatMoney(data.input.purchasePrice) }}</dd>
						</div>
						<div>
							<dt>假设期末房价</dt>
							<dd>{{ formatMoney(data.terminal.propertyValue) }}</dd>
						</div>
						<div>
							<dt>打平所需涨跌幅</dt>
							<dd>{{ formatSignedPercent(data.breakEven.changeRate) }}</dd>
						</div>
					</dl>
					<details class="inline-fold">
						<summary>
							<span>查看打平条件</span>
							<HousingIcon class="fold-arrow" name="chevron-down" :size="15" />
						</summary>
						<div class="report-copy">
							<p v-for="line in paragraphs" :key="line">{{ line }}</p>
						</div>
					</details>
				</template>
				<p v-else class="report-copy">{{ paragraphs[0] }}</p>
			</section>

			<section class="report-card">
				<div class="report-head">
					<h2><HousingIcon name="wallet" :size="20" />首月现金支出</h2>
				</div>
				<dl class="first-month">
					<div>
						<dt><i class="buy-dot"></i>买房</dt>
						<dd>{{ formatMoney(data.cash.firstMonthBuyer) }}</dd>
					</div>
					<div>
						<dt><i class="rent-dot"></i>租房</dt>
						<dd>{{ formatMoney(data.cash.firstMonthRenter) }}</dd>
					</div>
				</dl>
				<p v-if="priceToRent === null" class="report-copy">
					月租为 0，无法用年租金估算房价租金比。
				</p>
				<p v-else class="report-copy">
					当前静态租金回报为
					{{ formatPercent(annualRent / data.input.purchasePrice, 2) }}，房价相当于
					{{ formatNumber(priceToRent, 1) }} 年租金。
				</p>
				<details class="inline-fold">
					<summary>
						<span>查看月支出构成</span>
						<HousingIcon class="fold-arrow" name="chevron-down" :size="15" />
					</summary>
					<div class="report-copy">
						<p>买房含{{ buyerMonthText }}。</p>
						<p>租房含{{ renterMonthText }}。</p>
					</div>
				</details>
			</section>
		</div>

		<div class="report-folds">
			<details class="report-fold">
				<summary>
					<HousingIcon name="layers" :size="19" />
					<span>不同房价下的测算</span>
					<HousingIcon class="fold-arrow" name="chevron-down" :size="16" />
				</summary>
				<div class="report-content">
					<p>
						租房期末净资产固定为
						{{ formatMoney(data.terminal.renterNetWorth) }}。
					</p>
					<ComparisonDetails mode="scenario" :rows="data.sensitivity" />
				</div>
			</details>
			<ExpenseLedger :data="data" />
			<details ref="methodDetails" class="report-fold">
				<summary>
					<HousingIcon name="info" :size="19" />
					<span>计算说明</span>
					<HousingIcon class="fold-arrow" name="chevron-down" :size="16" />
				</summary>
				<div class="report-content">
					<ol>
						<li>
							两边从同一笔存款出发。默认存款刚好够买房的首付、税费、装修等前期费用。
						</li>
						<li>
							剩余资金按设定的年化收益率逐月复利。房贷月利率取年利率的十二分之一。
						</li>
						<li>
							月供、物业、房租等从各自的账户中扣除。测算未计工资，账户余额可以为负，表示这些开支占用资金的机会成本。
						</li>
						<li>
							归还本金会增加房屋净值，利息计入支出。装修按设定的残值比例计入期末价值。
						</li>
						<li>
							卖出时扣除交易成本和剩余贷款，继续持有时只扣除剩余贷款。租房押金在期末原额退回。
						</li>
						<li>
							打平房价使两边期末净资产相等。此模型按期末房价结算，期间的房价波动不影响结果。
						</li>
					</ol>
					<p>
						所有金额按名义值计算。租金与房价涨幅分别设定，通胀、学区、空置、搬迁摩擦和流动性未单独折算。实际银行月供可能因进位规则略有差异。
					</p>
					<p>输入保存在当前浏览器。测算结果仅供个人比较。</p>
				</div>
			</details>
		</div>

		<aside v-if="data.warnings.length" class="report-advisory">
			<h2><HousingIcon name="info" :size="17" />当前假设提醒</h2>
			<ul>
				<li v-for="warning in data.warnings" :key="warning">{{ warning }}</li>
			</ul>
		</aside>
	</section>
</template>

<script setup>
	import { computed, ref } from 'vue'
	import {
		formatMoney,
		formatNumber,
		formatPercent,
		formatSignedPercent
	} from '@/utils/housingFormat'
	import { breakEvenParagraphs } from '@/utils/housingNarration'
	import ComparisonDetails from './ComparisonDetails.vue'
	import ExpenseLedger from './ExpenseLedger.vue'
	import HousingIcon from './HousingIcon.vue'
	import NetWorthChart from './NetWorthChart.vue'

	const props = defineProps({ data: { type: Object, required: true } })
	const paragraphs = computed(() => breakEvenParagraphs(props.data))
	const annualRent = computed(() => props.data.input.monthlyRent * 12)
	const priceToRent = computed(() =>
		annualRent.value > 0 ? props.data.input.purchasePrice / annualRent.value : null
	)

	const buyerMonthText = computed(() => {
		const { mortgage, input } = props.data
		const amounts = [`月供 ${formatMoney(mortgage.firstPayment)}`]
		if (Math.abs(mortgage.firstPayment - mortgage.lastPayment) > 1 && mortgage.monthsPaid > 1) {
			amounts[0] += `（到第 ${mortgage.monthsPaid} 个月约为 ${formatMoney(mortgage.lastPayment)}）`
		}
		if (input.ownerMonthlyCost > 0)
			amounts.push(`持有成本 ${formatMoney(input.ownerMonthlyCost)}`)
		if (input.buyerMonthlySaving > 0)
			amounts.push(`扣除节省的 ${formatMoney(input.buyerMonthlySaving)}`)
		return amounts.join('，')
	})

	const renterMonthText = computed(() => {
		const { input } = props.data
		const amounts = [`月租 ${formatMoney(input.monthlyRent)}`]
		if (input.renterMonthlyExtra > 0)
			amounts.push(`其他支出 ${formatMoney(input.renterMonthlyExtra)}`)
		if (input.renterMonthlySaving > 0)
			amounts.push(`扣除节省的 ${formatMoney(input.renterMonthlySaving)}`)
		return amounts.join('，')
	})

	const methodDetails = ref(null)

	function openMethod() {
		const details = methodDetails.value
		if (!details) return
		details.open = true
		details.querySelector('summary').focus({ preventScroll: true })
		details.scrollIntoView({ block: 'start' })
	}

	defineExpose({ openMethod })
</script>

<style lang="scss" src="../result.scss"></style>
