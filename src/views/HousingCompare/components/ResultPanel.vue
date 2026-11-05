<template>
	<section class="results" aria-label="比较结果">
		<div v-if="!result.ok" class="card verdict is-error" role="alert">
			<p class="eyebrow">还不能比较</p>
			<ul class="error-list">
				<li v-for="error in result.errors" :key="error">{{ error }}</li>
			</ul>
		</div>

		<template v-else-if="data">
			<div class="card verdict" :data-leader="data.terminal.leader" aria-live="polite">
				<p class="eyebrow">期末净资产</p>
				<h2 id="verdict">{{ verdictTitle(data.terminal.leader) }}</h2>
				<p class="figure">{{ formatMoney(Math.abs(data.terminal.advantage)) }}</p>
				<p class="verdict-detail">{{ verdictDetail(data) }}</p>
				<div class="pair">
					<article>
						<h3>买房</h3>
						<p>{{ formatMoney(data.terminal.buyerNetWorth) }}</p>
					</article>
					<article>
						<h3>租房</h3>
						<p>{{ formatMoney(data.terminal.renterNetWorth) }}</p>
					</article>
				</div>
				<p class="note">
					这两个数没把工资算进去。居住开支会把账户往下拉，所以一边可以是负数，表示这些开支的机会成本已经超过存款和房子净值。看差额即可。
				</p>
			</div>

			<div class="card">
				<h3>跌到哪里打平</h3>
				<div v-if="scaleMarks.length > 0" class="scale" aria-hidden="true">
					<div class="scale-track">
						<span
							v-for="mark in scaleMarks"
							:key="mark.key"
							class="mark"
							:class="`mark-${mark.key}`"
							:style="{ left: mark.left }"
						>
							<em>{{ mark.label }}</em>
							<i />
						</span>
					</div>
				</div>
				<p
					v-for="(line, index) in paragraphs"
					:key="line"
					:class="index === 0 ? 'lead-line' : 'note'"
				>
					{{ line }}
				</p>
			</div>

			<div class="card">
				<h3>首月现金支出</h3>
				<div class="pair">
					<article>
						<p class="kicker">买房</p>
						<p class="money">{{ formatMoney(data.cash.firstMonthBuyer) }}</p>
						<p class="note">{{ buyerMonthText }}</p>
					</article>
					<article>
						<p class="kicker">租房</p>
						<p class="money">{{ formatMoney(data.cash.firstMonthRenter) }}</p>
						<p class="note">{{ renterMonthText }}</p>
					</article>
				</div>
				<p v-if="priceToRent === null" class="note">
					当前月租是 0，比较的是买房相对「把钱存着」。
				</p>
				<p v-else class="note">
					静态租金回报
					{{ formatPercent(annualRent / data.input.purchasePrice, 2) }}，房价租金比
					{{
						formatNumber(priceToRent, 1)
					}}
					年。这只说明当前租金相对房价高不高，不是结论。
				</p>
			</div>

			<div class="card">
				<h3>如果期末房价不是这个假设</h3>
				<div class="table-wrap">
					<table>
						<caption>
							租房期末净资产固定为
							{{
								formatMoney(data.terminal.renterNetWorth)
							}}。房价只改变买房一边。
						</caption>
						<thead>
							<tr>
								<th scope="col">相对买入价</th>
								<th scope="col">期末房价</th>
								<th scope="col">买房净资产</th>
								<th scope="col">买房比租房</th>
							</tr>
						</thead>
						<tbody>
							<tr
								v-for="row in data.sensitivity"
								:key="row.id"
								:class="{ 'is-assumed': row.kind === 'assumed' }"
							>
								<th scope="row">
									{{ formatSignedPercent(row.changeRate) }}
									<span v-if="row.kind === 'assumed'" class="tag">当前假设</span>
								</th>
								<td>{{ formatMoney(row.propertyValue) }}</td>
								<td>{{ formatMoney(row.buyerNetWorth) }}</td>
								<td :class="advantageClass(row)">
									{{
										row.leader === 'tie'
											? '打平'
											: formatSignedMoney(row.advantage)
									}}
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>

			<div class="card">
				<h3>住得更久会不会换边</h3>
				<p class="note">{{ data.summary }}</p>
				<NetWorthChart :series="data.series" :summary="data.summary" />
				<details class="fold">
					<summary>展开每年的净资产</summary>
					<div class="table-wrap">
						<table>
							<caption>
								假设在该年年末按当前规则离场。
							</caption>
							<thead>
								<tr>
									<th scope="col">第几年</th>
									<th scope="col">房价</th>
									<th scope="col">剩余贷款</th>
									<th scope="col">买房</th>
									<th scope="col">租房</th>
									<th scope="col">买房比租房</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="point in data.series" :key="point.year">
									<th scope="row">{{ point.year }}</th>
									<td>{{ formatMoney(point.propertyValue) }}</td>
									<td>{{ formatMoney(point.remainingLoan) }}</td>
									<td>{{ formatMoney(point.buyerNetWorth) }}</td>
									<td>{{ formatMoney(point.renterNetWorth) }}</td>
									<td>
										{{
											point.leader === 'tie'
												? '打平'
												: formatSignedMoney(point.advantage)
										}}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</details>
			</div>

			<div class="card">
				<h3>账是怎么累出来的</h3>
				<p class="note">
					比较用的存款是 {{ formatMoney(data.savingsUsed) }}。{{ savingsLead }}买房先花掉
					{{ formatMoney(data.purchase.upfront) }}，租房先锁住
					{{
						formatMoney(data.cash.deposit + data.cash.renterUpfrontFee)
					}}。剩下的钱按年化
					{{ formatPercent(data.input.investmentAnnualRate, 2) }} 月复利。
				</p>
				<div class="bill-grid">
					<div>
						<h4>买房</h4>
						<dl class="stats">
							<div
								v-for="row in buyerRows"
								:key="row.label"
								:class="{ 'is-strong': row.strong }"
							>
								<dt>{{ row.label }}</dt>
								<dd>{{ formatMoney(row.value) }}</dd>
							</div>
						</dl>
					</div>
					<div>
						<h4>租房</h4>
						<dl class="stats">
							<div
								v-for="row in renterRows"
								:key="row.label"
								:class="{ 'is-strong': row.strong }"
							>
								<dt>{{ row.label }}</dt>
								<dd>{{ formatMoney(row.value) }}</dd>
							</div>
						</dl>
					</div>
				</div>
				<p v-if="data.terminal.buyerLiquid < -1" class="note">
					买房理财账户为负，是因为月供和持有成本超出了账户里的钱。差额按理财收益率计了机会成本，不是又新借了一笔贷款。
				</p>
			</div>

			<div v-if="data.warnings.length > 0" class="card warning-card">
				<h3>使用前看一眼</h3>
				<ul>
					<li v-for="warning in data.warnings" :key="warning">{{ warning }}</li>
				</ul>
			</div>

			<details class="card method">
				<summary>这笔账怎么比</summary>
				<ol>
					<li>两边从同一笔存款出发。默认这笔钱刚好够买房的首付、税费和装修。</li>
					<li>
						没花掉的钱按你填的年化收益率按月复利。房贷按银行习惯，用年利率除以 12
						当月息。
					</li>
					<li>
						每个月的月供、物业、房租都从这笔账户里扣。账户可以变成负数，表示这些开支占用了本可以赚收益的钱。
					</li>
					<li>月供里的本金变成房子净值，利息是消耗。装修只按你填的残值计回期末房价。</li>
					<li>
						卖出时用期末房价减去卖出成本和剩余贷款。继续持有则按市值减贷款，不扣卖出成本。租房退回押金。
					</li>
					<li>
						打平价是让两边期末净资产相等的房价。中间先涨后跌还是反过来，只要期末卖价一样，结论就一样。
					</li>
				</ol>
				<p>
					金额都是名义值，没有再乘一次通胀。租金涨幅和房价涨幅请分开填。学区、空置、搬迁摩擦和流动性没有折成钱。月供按公式计算，未做银行的分位进位。
				</p>
				<p>输入只留在这台浏览器里，不会上传。这不是购房建议。</p>
			</details>
		</template>
	</section>
</template>

<script setup>
	import { computed } from 'vue'
	import {
		formatMoney,
		formatNumber,
		formatPercent,
		formatSignedMoney,
		formatSignedPercent
	} from '@/utils/housingFormat'
	import { breakEvenParagraphs, verdictDetail, verdictTitle } from '@/utils/housingNarration'
	import NetWorthChart from './NetWorthChart.vue'

	const props = defineProps({
		result: { type: Object, required: true }
	})

	const data = computed(() => (props.result.ok ? props.result.data : null))
	const savingsLead = computed(() => {
		if (!data.value) return ''
		return data.value.input.savings === null
			? '按买房前期现金自动取值。'
			: '这是你填的存款，两边一样。'
	})
	const paragraphs = computed(() => (data.value ? breakEvenParagraphs(data.value) : []))
	const annualRent = computed(() => (data.value ? data.value.input.monthlyRent * 12 : 0))
	const priceToRent = computed(() => {
		if (!data.value || annualRent.value <= 0) return null
		return data.value.input.purchasePrice / annualRent.value
	})

	const scaleMarks = computed(() => {
		if (!data.value?.breakEven || data.value.breakEven.buyerWinsAtZero) return []
		const purchase = data.value.input.purchasePrice
		const assumed = data.value.terminal.propertyValue
		const even = Math.max(0, data.value.breakEven.propertyValue)
		const max = Math.max(purchase, assumed, even, 1) * 1.08
		return mergeMarks(
			[
				{ key: 'purchase', label: '买入价', value: purchase },
				{ key: 'assumed', label: '假设期末', value: assumed },
				{ key: 'even', label: '打平价', value: even }
			],
			max
		).map((mark) => ({
			...mark,
			left: `${(mark.value / max) * 100}%`
		}))
	})

	const buyerMonthText = computed(() => {
		if (!data.value) return ''
		const current = data.value
		const payment =
			Math.abs(current.mortgage.firstPayment - current.mortgage.lastPayment) > 1 &&
			current.mortgage.monthsPaid > 1
				? `首月月供 ${formatMoney(current.mortgage.firstPayment)}，到第 ${current.mortgage.monthsPaid} 个月约为 ${formatMoney(current.mortgage.lastPayment)}`
				: `月供 ${formatMoney(current.mortgage.firstPayment)}`
		const owner =
			current.input.ownerMonthlyCost > 0
				? `，持有 ${formatMoney(current.input.ownerMonthlyCost)}`
				: ''
		const saving =
			current.input.buyerMonthlySaving > 0
				? `，节省 ${formatMoney(current.input.buyerMonthlySaving)}`
				: ''
		return `${payment}${owner}${saving}`
	})

	const renterMonthText = computed(() => {
		if (!data.value) return ''
		const current = data.value
		const extra =
			current.input.renterMonthlyExtra > 0
				? `，其他 ${formatMoney(current.input.renterMonthlyExtra)}`
				: ''
		const saving =
			current.input.renterMonthlySaving > 0
				? `，节省 ${formatMoney(current.input.renterMonthlySaving)}`
				: ''
		return `月租 ${formatMoney(current.input.monthlyRent)}${extra}${saving}`
	})

	const buyerRows = computed(() => {
		if (!data.value) return []
		const current = data.value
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
		if (!data.value) return []
		const current = data.value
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

	function advantageClass(row) {
		if (row.leader === 'tie') return undefined
		return `num-${row.leader}`
	}

	function mergeMarks(marks, max) {
		const merged = []
		for (const mark of marks) {
			const hit = merged.find((item) => Math.abs(item.value - mark.value) / max < 0.02)
			if (hit) {
				hit.label = `${hit.label} / ${mark.label}`
				continue
			}
			merged.push({ ...mark })
		}
		return merged
	}
</script>
