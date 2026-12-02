<template>
	<section class="decision-results" aria-label="持有与卖房测算结果">
		<div class="result-banner">
			<img src="../HousingCompare/residences.webp" alt="" width="720" height="480" />
			<div class="hero-metrics">
				<div class="hero-metric">
					<h2>
						<HousingIcon name="wallet" :size="17" />{{
							data.sellNowCash < 0 ? '现在卖房需补足' : '现在卖房净到手'
						}}
					</h2>
					<p class="metric-value">{{ formatMoney(Math.abs(data.sellNowCash)) }}</p>
					<p class="metric-hint">
						当前剩余贷款本金 <strong>{{ formatMoney(data.principal) }}</strong>
					</p>
				</div>
				<div class="hero-metric threshold">
					<h2>
						<HousingIcon name="scale" :size="17" />{{ form.years }} 年后{{
							data.holdWinsAtZero ? '最低所需售价' : '打平售价'
						}}
					</h2>
					<p class="metric-value">{{ formatMoney(data.breakEvenPrice) }}</p>
					<p v-if="data.holdWinsAtZero" class="metric-hint">
						房价降至零，持有方案仍有优势
					</p>
					<p v-else class="metric-hint">
						相对当前售价 {{ signedPercent(data.breakEvenChangePercent) }}
					</p>
				</div>
			</div>
			<div class="banner-reading">
				<p v-if="Math.abs(data.advantage) < 1">
					{{ form.years }} 年后，两边净资产相差不到 1 元。
				</p>
				<p v-else>
					按当前房价情景，{{ form.years }} 年后{{
						data.advantage > 0 ? '持有自住' : '卖房转租'
					}}的净资产多 <strong>{{ formatMoney(Math.abs(data.advantage)) }}</strong
					>。
				</p>
				<a href="#decision-comparison-heading"
					>查看详细对比 <HousingIcon name="arrow-right" :size="15"
				/></a>
			</div>
		</div>

		<section class="result-card next-payment" aria-labelledby="decision-mortgage-heading">
			<div class="payment-heading">
				<h2 id="decision-mortgage-heading">
					<HousingIcon name="calendar" :size="21" />下期房贷月供
				</h2>
				<button type="button" class="edit-mortgage" @click="emit('editMortgage')">
					{{ data.principal === 0 ? '填写房贷' : '修改房贷' }}
					<HousingIcon name="arrow-right" :size="15" />
				</button>
			</div>
			<p class="monthly-amount">
				{{ formatNumber(data.nextMortgage.payment, 2) }} <span>元</span>
			</p>
			<dl class="mortgage-split">
				<div>
					<dt>其中本金</dt>
					<dd>{{ formatNumber(data.nextMortgage.principal, 2) }} 元</dd>
				</div>
				<div>
					<dt>其中利息</dt>
					<dd>{{ formatNumber(data.nextMortgage.interest, 2) }} 元</dd>
				</div>
			</dl>
			<p class="compare-note">
				<template v-if="data.principal === 0">当前房贷余额为零。</template>
				<template v-else-if="form.repaymentType === 'equal-payment'"
					>等额本息，利率不变时各期月供相同。</template
				>
				<template v-else-if="data.monthlyMortgageDecrease > 0"
					>等额本金，月供每期递减约
					{{ formatNumber(data.monthlyMortgageDecrease, 2) }} 元。</template
				>
				物业等持有成本另计，每月 {{ formatNumber(form.ownerMonthly, 2) }} 元。
			</p>
		</section>

		<section class="result-card" aria-labelledby="decision-scenario-heading">
			<h2 id="decision-scenario-heading">
				<HousingIcon name="trend" :size="21" />模拟未来房价
			</h2>
			<div class="scenario-value">
				<label for="decision-price-change">{{ form.years }} 年后房价较今天</label>
				<output for="decision-price-change">{{
					signedPercent(form.futureChangePercent)
				}}</output>
			</div>
			<div class="range-row">
				<button
					type="button"
					:disabled="form.futureChangePercent <= -100"
					aria-label="降低 0.1 个百分点"
					@click="adjustChange(-0.1)"
				>
					−
				</button>
				<div class="range-track">
					<span v-if="showThreshold" class="range-markers" aria-hidden="true"
						><i :style="{ left: thresholdPosition }"
					/></span>
					<input
						id="decision-price-change"
						type="range"
						min="-100"
						max="100"
						step="0.1"
						:value="form.futureChangePercent"
						:aria-valuetext="signedPercent(form.futureChangePercent)"
						aria-describedby="decision-slider-hint"
						@input="
							emit('update:futureChangePercent', $event.currentTarget.valueAsNumber)
						"
					/>
				</div>
				<button
					type="button"
					:disabled="form.futureChangePercent >= 100"
					aria-label="提高 0.1 个百分点"
					@click="adjustChange(0.1)"
				>
					+
				</button>
			</div>
			<div class="range-scale" aria-hidden="true">
				<span>−100%</span><span>0%</span><span>+100%</span>
			</div>
			<p v-if="showThreshold" class="threshold-legend">
				<span aria-hidden="true"></span>打平点
				{{ signedPercent(data.breakEvenChangePercent) }}
			</p>
			<p id="decision-slider-hint" class="sr-only">
				使用加减按钮或方向键可微调 0.1 个百分点。
			</p>
			<dl class="scenario-projection">
				<div>
					<dt>预期期末售价</dt>
					<dd>{{ formatMoney(data.futurePrice) }}</dd>
				</div>
				<div>
					<dt>{{ form.years }} 年后剩余本金</dt>
					<dd>{{ formatMoney(data.remainingLoan) }}</dd>
				</div>
			</dl>
			<DecisionPriceScenarios :scenarios="data.priceScenarios" :years="form.years" />
		</section>

		<section
			class="result-card decision-analysis"
			aria-labelledby="decision-comparison-heading"
		>
			<h2 id="decision-comparison-heading" tabindex="-1">
				<HousingIcon name="chart" :size="21" />两种方案对比
			</h2>
			<p class="analysis-reading">{{ monthlyComparison }}{{ breakEvenComparison }}</p>
			<table class="comparison-total">
				<caption class="sr-only">
					首月、比较期现金支出和期末净资产
				</caption>
				<thead>
					<tr>
						<th scope="col"><span class="sr-only">指标</span></th>
						<th scope="col"><span class="path-label hold">持有自住</span></th>
						<th scope="col"><span class="path-label sell">卖房转租</span></th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<th scope="row">首月日常支出</th>
						<td>{{ formatNumber(data.holdMonthly, 2) }} 元</td>
						<td>{{ formatNumber(data.rentMonthly, 2) }} 元</td>
					</tr>
					<tr>
						<th scope="row">{{ form.years }} 年累计支出</th>
						<td>{{ formatMoney(data.analysis.holdOutlay) }}</td>
						<td>{{ formatMoney(data.analysis.rentOutlay) }}</td>
					</tr>
					<tr class="total-row">
						<th scope="row">期末净资产</th>
						<td>{{ formatMoney(data.holdWealth) }}</td>
						<td>{{ formatMoney(data.sellWealth) }}</td>
					</tr>
				</tbody>
			</table>

			<h3 class="analysis-heading">{{ form.years }} 年的现金支出去向</h3>
			<div class="analysis-accounts">
				<div>
					<h4 class="hold">持有自住</h4>
					<dl class="ledger-lines">
						<div>
							<dt>累计月供</dt>
							<dd>{{ formatMoney(data.mortgagePaid) }}</dd>
						</div>
						<div class="component-row">
							<dt>其中偿还本金</dt>
							<dd>{{ formatMoney(data.analysis.principalRepaid) }}</dd>
						</div>
						<div class="component-row">
							<dt>其中贷款利息</dt>
							<dd>{{ formatMoney(data.interestPaid) }}</dd>
						</div>
						<div>
							<dt>物业等持有成本</dt>
							<dd>{{ formatMoney(data.analysis.ownerCostPaid) }}</dd>
						</div>
					</dl>
				</div>
				<div>
					<h4 class="sell">卖房转租</h4>
					<dl class="ledger-lines">
						<div>
							<dt>累计租金</dt>
							<dd>{{ formatMoney(data.rentPaid) }}</dd>
						</div>
						<div>
							<dt>搬家及中介费</dt>
							<dd>{{ formatMoney(form.moveCost) }}</dd>
						</div>
						<div>
							<dt>暂付押金（期末退回）</dt>
							<dd>{{ formatMoney(data.deposit) }}</dd>
						</div>
					</dl>
				</div>
			</div>
			<p class="compare-note">
				累计支出包含实际支付的月供。还本会减少卖房时须清偿的贷款，利息才是借款成本。押金只在租期内占用资金。
			</p>

			<h3 class="analysis-heading">期末净资产如何得出</h3>
			<table class="settlement-table">
				<caption class="sr-only">
					卖房回款减去支出，加上资金收益或占用成本，得到两种方案的期末净资产
				</caption>
				<thead>
					<tr>
						<th scope="col">项目</th>
						<th scope="col">持有自住</th>
						<th scope="col">卖房转租</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<th scope="row">卖房净回款</th>
						<td>
							{{ formatMoney(data.analysis.holdSaleProceeds) }}<small>期末卖出</small>
						</td>
						<td>{{ formatMoney(data.sellNowCash) }}<small>现在卖出</small></td>
					</tr>
					<tr>
						<th scope="row">扣除累计支出</th>
						<td>{{ formatMoney(-data.analysis.holdOutlay) }}</td>
						<td>{{ formatMoney(-data.analysis.rentOutlay) }}</td>
					</tr>
					<tr>
						<th scope="row">资金收益或占用成本</th>
						<td>{{ formatSignedMoney(data.analysis.holdInvestmentEffect) }}</td>
						<td>{{ formatSignedMoney(data.analysis.sellInvestmentEffect) }}</td>
					</tr>
					<tr class="total-row">
						<th scope="row">期末净资产</th>
						<td>{{ formatMoney(data.holdWealth) }}</td>
						<td>{{ formatMoney(data.sellWealth) }}</td>
					</tr>
				</tbody>
			</table>
			<p class="compare-note">
				卖房净回款已扣交易费用和当时的贷款余额。每月资金余额按年化
				{{ form.investmentPercent }}%
				折算，余额为负时计入资金占用影响。两边相同的工资收入与原有存款已从比较中抵消。
			</p>
			<p v-if="largestDifference" class="analysis-insight">{{ largestDifference }}</p>
		</section>

		<details class="result-card sale-breakdown">
			<summary>
				<HousingIcon name="list" :size="18" />
				现在卖房的结算明细
				<HousingIcon name="chevron-down" :size="16" class="breakdown-chevron" />
			</summary>
			<dl class="ledger-lines">
				<div>
					<dt>当前预计成交价</dt>
					<dd>{{ formatMoney(data.currentPrice) }}</dd>
				</div>
				<div>
					<dt>扣除当前剩余本金</dt>
					<dd>{{ formatMoney(-data.principal) }}</dd>
				</div>
				<div>
					<dt>扣除卖房交易费</dt>
					<dd>{{ formatMoney(-data.sellNowFee) }}</dd>
				</div>
				<div>
					<dt>扣除提前结清费</dt>
					<dd>{{ formatMoney(-data.settlementFee) }}</dd>
				</div>
				<div class="ledger-total">
					<dt>{{ data.sellNowCash < 0 ? '需要另行补足' : '卖房净到手' }}</dt>
					<dd>{{ formatMoney(Math.abs(data.sellNowCash)) }}</dd>
				</div>
			</dl>
		</details>

		<section
			v-if="data.history"
			class="result-card purchase-history"
			aria-labelledby="decision-history-heading"
		>
			<h2 id="decision-history-heading">
				<HousingIcon name="book" :size="21" />购房与还款账单
			</h2>
			<p class="history-intro">
				买入总价 {{ formatMoney(data.history.purchasePrice) }}，其中贷款
				{{ formatMoney(data.history.originalLoan) }}。当前估价较买入价
				{{ formatSignedMoney(data.historicalPriceChange) }}。
			</p>
			<dl class="history-highlights">
				<div>
					<dt>购房首付</dt>
					<dd>{{ formatMoney(data.history.downPayment) }}</dd>
				</div>
				<div>
					<dt>累计已还本金</dt>
					<dd>{{ formatMoney(data.history.repaidPrincipal) }}</dd>
				</div>
				<div>
					<dt>当前剩余本金</dt>
					<dd>{{ formatMoney(data.principal) }}</dd>
				</div>
			</dl>
			<dl class="ledger-lines">
				<div>
					<dt>累计已付利息</dt>
					<dd>
						{{
							data.history.paidInterest === null
								? '未填写'
								: formatMoney(data.history.paidInterest)
						}}
					</dd>
				</div>
				<div>
					<dt>累计还款（本金＋利息）</dt>
					<dd>
						{{
							data.history.paidToBank === null
								? '待补利息'
								: formatMoney(data.history.paidToBank)
						}}
					</dd>
				</div>
				<div class="ledger-total">
					<dt>首付与累计还款合计</dt>
					<dd>
						{{
							data.history.paidCash === null
								? '待补利息'
								: formatMoney(data.history.paidCash)
						}}
					</dd>
				</div>
			</dl>
			<p class="history-note">
				这笔账记录截至今天已付的款项。两种方案从当前剩余本金开始比较。
			</p>
		</section>

		<p
			v-if="!data.history && data.historicalPriceChange !== null"
			class="history-note price-change"
		>
			历史买入价
			{{ formatMoney(form.originalPriceWan * 10000) }}，当前预计成交价
			{{ formatMoney(data.currentPrice) }}，价差
			{{ formatSignedMoney(data.historicalPriceChange) }}。
		</p>
	</section>
</template>

<script setup>
	import { computed } from 'vue'
	import {
		formatMoney,
		formatNumber,
		formatSignedMoney,
		formatSignedPercent
	} from '@/utils/housingFormat'
	import HousingIcon from '../HousingCompare/components/HousingIcon.vue'
	import DecisionPriceScenarios from './DecisionPriceScenarios.vue'

	const props = defineProps({
		form: { type: Object, required: true },
		data: { type: Object, required: true }
	})
	const emit = defineEmits(['update:futureChangePercent', 'editMortgage'])

	const showThreshold = computed(
		() =>
			!props.data.holdWinsAtZero &&
			props.data.breakEvenChangePercent >= -100 &&
			props.data.breakEvenChangePercent <= 100
	)
	const thresholdPosition = computed(() => `${(100 + props.data.breakEvenChangePercent) / 2}%`)

	const monthlyComparison = computed(() => {
		const difference = props.data.holdMonthly - props.data.rentMonthly
		if (Math.abs(difference) < 0.005) return '两种方案首月日常支出相同。'
		return `首月${difference > 0 ? '持有自住' : '卖房转租'}多付 ${formatNumber(Math.abs(difference), 2)} 元。`
	})
	const breakEvenComparison = computed(() => {
		const { holdWinsAtZero, futurePrice, breakEvenPrice } = props.data
		if (holdWinsAtZero) return '即使期末房价降到零，持有方案的净资产仍较高。'
		const gap = futurePrice - breakEvenPrice
		if (Math.abs(gap) < 1) return '预期售价与打平价相差不到 1 元。'
		return `在当前情景下，期末售价比打平价${gap > 0 ? '高' : '低'} ${formatMoney(Math.abs(gap))}。`
	})
	const largestDifference = computed(() => {
		const { analysis, sellNowCash } = props.data
		const differences = [
			{
				item: '卖房净回款',
				contribution: analysis.holdSaleProceeds - sellNowCash
			},
			{
				item: '累计居住支出',
				contribution: analysis.rentOutlay - analysis.holdOutlay
			},
			{
				item: '资金收益及占用成本',
				contribution: analysis.holdInvestmentEffect - analysis.sellInvestmentEffect
			}
		]
		const largest = differences.reduce((greatest, next) =>
			Math.abs(next.contribution) > Math.abs(greatest.contribution) ? next : greatest
		)
		if (Math.abs(largest.contribution) < 1) return ''
		const leader = largest.contribution > 0 ? '持有自住' : '卖房转租'
		return `对净资产差额影响最大的是${largest.item}，这一项使${leader}相对多出 ${formatMoney(Math.abs(largest.contribution))}。`
	})

	function signedPercent(percent) {
		return formatSignedPercent(percent / 100, 1)
	}

	function adjustChange(step) {
		const next = Math.round((props.form.futureChangePercent + step) * 10) / 10
		emit('update:futureChangePercent', Math.max(-100, Math.min(100, next)))
	}
</script>

<style scoped>
	.decision-results {
		container-type: inline-size;
		display: grid;
		gap: 14px;
		min-width: 0;
		color: #20382e;
		font-variant-numeric: tabular-nums;
	}

	.result-banner {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		border-radius: 17px;
		background: #154134;
		color: #f5faee;
	}

	.result-banner img {
		position: absolute;
		z-index: -1;
		inset: 0 0 0 auto;
		width: 34%;
		height: 100%;
		object-fit: contain;
		object-position: right center;
		mix-blend-mode: lighten;
		opacity: 0.78;
		mask-image: linear-gradient(to right, transparent, black 38%);
	}

	.hero-metrics {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 24px;
		width: 82%;
		padding: 27px 24px;
	}

	.hero-metric h2,
	.result-card h2 {
		display: flex;
		align-items: center;
		gap: 7px;
		line-height: 1.4;
	}

	.hero-metric h2 {
		font-size: 14px;
		font-weight: 550;
		color: #e4eee1;
	}

	.metric-value {
		margin: 6px 0;
		font-size: clamp(25px, 4.4cqi, 38px);
		line-height: 1.2;
		font-weight: 650;
		letter-spacing: -0.035em;
		overflow-wrap: anywhere;
	}

	.threshold .metric-value {
		color: #e5f5b7;
	}

	.metric-hint {
		font-size: 12px;
		line-height: 1.6;
		color: #d5e4d5;
	}

	.history-note,
	.compare-note {
		color: #52685b;
		font-size: 13px;
		line-height: 1.7;
		overflow-wrap: anywhere;
	}

	.price-change {
		padding-inline: 3px;
	}

	.payment-heading,
	.edit-mortgage {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.payment-heading {
		justify-content: space-between;
		flex-wrap: wrap;
	}

	.edit-mortgage {
		min-height: 44px;
		margin-block: -7px;
		padding-inline: 6px;
		border: 0;
		color: #286046;
		background: transparent;
		font: inherit;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
	}

	.edit-mortgage:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.monthly-amount {
		margin: 9px 0 11px;
		color: #244d38;
		font-size: clamp(27px, 4.5cqi, 36px);
		font-weight: 650;
		letter-spacing: -0.025em;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}

	.monthly-amount span {
		font-size: 16px;
		font-weight: 550;
	}

	.mortgage-split {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		padding: 10px 14px;
		margin: 0 0 10px;
		background: #f2f6ee;
		border-radius: 8px;
	}

	.mortgage-split dt {
		color: #52685b;
		font-size: 13px;
	}

	.mortgage-split dd {
		font-size: 15px;
		font-weight: 600;
		margin: 3px 0 0;
		overflow-wrap: anywhere;
	}

	.result-card.sale-breakdown {
		padding-block: 0;
	}

	.sale-breakdown summary {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding-block: 12px;
		color: #285b45;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		list-style: none;
	}

	.sale-breakdown summary::-webkit-details-marker {
		display: none;
	}

	.breakdown-chevron {
		margin-left: auto;
	}

	.sale-breakdown[open] .breakdown-chevron {
		transform: rotate(180deg);
	}

	.ledger-lines {
		padding-bottom: 4px;
		font-size: 14px;
	}

	.ledger-lines div,
	.history-highlights div {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 3px 12px;
		padding-block: 7px;
	}

	.ledger-lines dt,
	.history-highlights dt {
		color: #52685b;
	}

	.ledger-lines dd,
	.history-highlights dd {
		margin-left: auto;
		text-align: right;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.ledger-lines .ledger-total {
		margin-top: 3px;
		padding-block: 10px;
		border-top: 1px solid #dce2d7;
	}

	.ledger-total dt,
	.ledger-total dd {
		color: #213d2d;
		font-weight: 650;
	}

	.history-intro {
		margin: 8px 0 12px;
		font-size: 14px;
		line-height: 1.6;
	}

	.history-highlights {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 8px;
		padding: 13px 15px;
		border-radius: 9px;
		background: #f0f5ed;
	}

	.history-highlights div {
		display: block;
		padding: 0;
	}

	.history-highlights dt {
		font-size: 13px;
	}

	.history-highlights dd {
		margin: 3px 0 0;
		text-align: left;
		font-size: clamp(17px, 3.5cqi, 22px);
		color: #244d38;
	}

	.result-card {
		padding: clamp(16px, 3.5cqi, 24px);
		min-width: 0;
		background: #fff;
		border: 1px solid #dce2d7;
		border-radius: 16px;
	}

	.result-card h2 {
		font-size: 18px;
		font-weight: 650;
	}

	.result-card h2 svg {
		color: #29664f;
	}

	.scenario-value {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 3px 10px;
		margin-top: 16px;
	}

	.scenario-value label,
	.scenario-projection dt {
		color: #52685b;
		font-size: 14px;
	}

	.scenario-value output {
		font-size: 22px;
		color: #256149;
		font-weight: 650;
	}

	.range-row {
		display: grid;
		align-items: center;
		grid-template-columns: 44px minmax(0, 1fr) 44px;
		gap: 9px;
	}

	.range-row button {
		width: 44px;
		height: 44px;
		border: 1px solid #dce2d7;
		border-radius: 8px;
		background: #f5f7f0;
		color: #215940;
		font: inherit;
		font-size: 20px;
		cursor: pointer;
	}

	.range-row button:disabled {
		opacity: 0.42;
		cursor: default;
	}

	.range-track {
		position: relative;
		display: grid;
		min-width: 0;
		align-items: center;
	}

	.range-markers {
		position: absolute;
		inset-inline: 8px;
		top: calc(50% + 8px);
		pointer-events: none;
	}

	.range-markers i,
	.threshold-legend span {
		display: inline-block;
		width: 7px;
		height: 7px;
		background: #916533;
		transform: rotate(45deg);
	}

	.range-markers i {
		position: absolute;
		margin-left: -3.5px;
	}

	.threshold-legend {
		display: flex;
		align-items: center;
		gap: 7px;
		margin-top: 6px;
		color: #77562d;
		font-size: 12px;
	}

	.range-row input {
		width: 100%;
		height: 44px;
		accent-color: #29664f;
		cursor: pointer;
	}

	.range-row :focus-visible {
		outline: 2px solid #287554;
		outline-offset: 2px;
	}

	.range-scale {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: -2px 53px 0;
		color: #617266;
		font-size: 11px;
	}

	.scenario-projection {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-top: 16px;
		padding: 13px 16px;
		background: #f2f6ee;
		border-radius: 10px;
	}

	.scenario-projection dd {
		margin: 2px 0 0;
		font-size: clamp(17px, 3.6cqi, 23px);
		font-weight: 650;
		overflow-wrap: anywhere;
	}

	.analysis-reading {
		margin-top: 12px;
		font-size: 15px;
		line-height: 1.65;
	}

	.banner-reading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 12px;
		padding: 3px clamp(16px, 3.5cqi, 24px);
		background: #103b30;
		border-top: 1px solid #527261;
		font-size: 14px;
	}
	.banner-reading p {
		padding-block: 7px;
		overflow-wrap: anywhere;
	}
	.banner-reading strong {
		color: #e5f5b7;
	}
	.banner-reading a {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		min-height: 44px;
		color: #e5f5b7;
		text-underline-offset: 4px;
	}
	.analysis-heading {
		margin: 22px 0 10px;
		font-size: 16px;
		font-weight: 650;
	}
	.analysis-accounts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
		gap: 12px;
		margin-bottom: 8px;
	}
	.analysis-accounts > div {
		padding: 11px 13px;
		border: 1px solid #e1e6de;
		border-radius: 9px;
	}
	.analysis-accounts h4 {
		margin-bottom: 4px;
		font-size: 14px;
	}
	.analysis-accounts .ledger-lines {
		padding: 0;
	}
	.analysis-accounts .ledger-lines div {
		padding-block: 4px;
		font-size: 13px;
	}
	.analysis-accounts .ledger-lines .component-row {
		padding-left: 10px;
		font-size: 12px;
	}
	.analysis-insight {
		padding: 10px 13px;
		margin-top: 14px;
		border-radius: 8px;
		background: #f0f5ed;
		color: #244d38;
		font-size: 14px;
		line-height: 1.6;
	}
	.settlement-table small {
		display: block;
		color: #52685b;
		font-weight: 400;
		font-size: 12px;
	}
	.total-row {
		background: #f0f5ed;
	}
	.total-row th,
	.total-row td {
		color: #244d38;
		font-weight: 650;
	}

	table {
		width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
		margin: 13px 0;
		font-size: 14px;
	}

	td,
	th {
		padding: 10px 3px;
		text-align: right;
		overflow-wrap: anywhere;
		border-bottom: 1px solid #e1e6de;
	}

	th:first-child {
		width: 30%;
		text-align: left;
	}

	tbody th {
		color: #52685b;
		font-weight: 500;
	}

	tbody td {
		font-weight: 600;
	}

	.path-label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 13px;
	}

	.path-label::before {
		content: '';
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: currentColor;
	}

	.hold {
		color: #29664f;
	}

	.sell {
		color: #9f5031;
	}

	@container (max-width: 530px) {
		.hero-metrics {
			width: 100%;
			grid-template-columns: 1fr;
			gap: 13px;
			padding: 20px;
		}

		.result-banner img {
			width: 45%;
			height: 80%;
			inset: 0 0 auto auto;
			opacity: 0.7;
		}

		.hero-metric {
			max-width: 78%;
		}

		.threshold {
			padding-top: 12px;
			border-top: 1px solid #537565;
		}

		.metric-value {
			font-size: 28px;
		}
	}

	@container (max-width: 430px) {
		.history-highlights {
			grid-template-columns: 1fr;
			gap: 4px;
		}
		.history-highlights div {
			display: flex;
		}
		.history-highlights dd {
			margin: 0 0 0 auto;
			text-align: right;
			font-size: 17px;
		}
	}

	@container (max-width: 340px) {
		.result-card {
			padding: 14px;
		}

		.scenario-projection {
			padding: 11px;
		}

		td,
		th,
		.scenario-projection dt {
			font-size: 13px;
		}
	}
</style>
