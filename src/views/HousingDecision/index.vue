<template>
	<div class="housing-compare decision-page">
		<header class="site-bar">
			<div class="page-width bar-inner">
				<div class="wordmark">
					<span class="brand-icon"><HousingIcon name="buildings" :size="25" /></span
					>居住账本
				</div>
				<div class="bar-actions">
					<RouterLink class="method-link" :to="{ name: 'HousingCompare' }"
						>租房买房计算器</RouterLink
					>
					<RouterLink
						class="method-link"
						:to="{ name: 'HousingDecision', query: { preview: 'mobile' } }"
					>
						<HousingIcon name="phone" :size="16" />手机预览
					</RouterLink>
				</div>
			</div>
		</header>
		<main class="page-width workspace">
			<div class="workspace-intro">
				<div>
					<h1>卖房还是继续持有</h1>
					<p class="decision-description">
						如果现在卖房去租住，或一直保留这套房自住，{{ form.years }}
						年后各有多少净资产？
					</p>
				</div>
				<button class="reset-button" type="button" @click="resetExample">
					<HousingIcon name="rotate" :size="16" />恢复示例
				</button>
			</div>
			<div class="workspace-grid" :data-view="view">
				<div id="decision-inputs" class="input-column">
					<div
						v-if="!result.ok && view === 'inputs'"
						class="decision-errors"
						role="alert"
					>
						<ul>
							<li v-for="message in result.errors" :key="message">{{ message }}</li>
						</ul>
					</div>
					<DecisionInputs :key="resetCount" v-model:form="form" />
				</div>
				<div id="decision-results" class="result-column">
					<DecisionResults
						v-if="result.ok"
						:data="result.data"
						:form="form"
						@update:future-change-percent="changeScenario"
						@edit-mortgage="focusInput('decision-loan-heading')"
						@edit-budget="focusInput('decision-include-budget')"
					/>
					<section v-else class="invalid-result" role="alert">
						<HousingIcon name="info" />
						<div>
							<h2>请检查测算参数</h2>
							<ul>
								<li v-for="message in result.errors" :key="message">
									{{ message }}
								</li>
							</ul>
						</div>
					</section>
					<details class="decision-method">
						<summary>这两种方案怎么算？</summary>
						<p>
							现在卖房，按今天的成交价扣除交易费用、剩余贷款和提前结清费。用净回款支付搬家费、租房佣金和押金，随后逐月付租。期末净资产等于现金余额加可退押金。
						</p>
						<p>
							保留房屋自住，每月支付房贷和持有费用。期末净资产等于现金余额加房屋净值，房屋净值按当时市值减去剩余贷款计算。
						</p>
						<p>
							填入现有现金和每月扣除非住房支出后的结余，即可计入两种方案的总净资产。资金按同一收益率逐月折算，负余额计入资金占用成本。
						</p>
						<p>
							购房记录用买入总价减去首付和累计已还本金，得出今天还欠银行的本金。已付利息只计入历史还款。下期月供按这笔余额、剩余期数、当前利率和还款方式估算。
						</p>
						<p>
							打平市值是使两种方案期末净资产相等的房屋市值。比较从今天开始，过去付过的首付、本金与利息只在购房记录中汇总。
						</p>
						<p>
							两种住法按相同居住需求比较。租金可参考同地段、相近面积和装修的实际报价。已知的维修、续租、通勤差额及税收优惠可按发生月份添加。成交时间、未来政策与居住稳定性仍需结合实际情况判断。
						</p>
					</details>
				</div>
			</div>
			<RouterLink class="decision-back" :to="{ name: 'HousingCompare' }"
				>返回租房买房计算器</RouterLink
			>
		</main>
		<nav class="mobile-action-bar" aria-label="切换测算视图">
			<div class="decision-switch">
				<button
					v-for="tab in tabs"
					:key="tab.value"
					type="button"
					:aria-pressed="view === tab.value"
					:aria-controls="'decision-' + tab.value"
					@click="selectView(tab.value)"
				>
					<HousingIcon :name="tab.icon" :size="17" />{{ tab.label }}
				</button>
			</div>
		</nav>
	</div>
</template>

<script setup>
	import { ref, computed, nextTick, watch } from 'vue'
	import { usePageBodyClass } from '@/composables/usePageBodyClass'
	import {
		compareDecision,
		defaultDecisionForm,
		upgradeDecisionForm
	} from '@/utils/housingDecision'
	import HousingIcon from '../HousingCompare/components/HousingIcon.vue'
	import DecisionInputs from './DecisionInputs.vue'
	import DecisionResults from './DecisionResults.vue'

	usePageBodyClass('housing-page-active')
	const storageKey = 'housing-sell-or-hold-v1'
	const tabs = [
		{ value: 'inputs', icon: 'sliders', label: '调整参数' },
		{ value: 'results', icon: 'scale', label: '看测算结果' }
	]
	const form = ref(loadScenario())
	const view = ref(tabs[0].value)
	const resetCount = ref(0)
	const result = computed(() => compareDecision(form.value))

	watch(form, (scenario) => {
		if (!result.value.ok) return
		try {
			localStorage.setItem(storageKey, JSON.stringify(scenario))
		} catch {
			// 禁用本地存储时仍可在当前页试算。
		}
	})

	function loadScenario() {
		try {
			const saved = JSON.parse(localStorage.getItem(storageKey))
			return upgradeDecisionForm(saved) ?? defaultDecisionForm()
		} catch {
			// 损坏的数据或不可用的存储使用示例参数。
		}
		return defaultDecisionForm()
	}

	function resetExample() {
		form.value = defaultDecisionForm()
		resetCount.value++
	}
	function changeScenario(percent) {
		form.value = { ...form.value, futureChangePercent: percent }
	}
	function selectView(nextView) {
		view.value = nextView
		window.scrollTo({ top: 0 })
	}

	async function focusInput(id) {
		view.value = 'inputs'
		await nextTick()
		const input = document.getElementById(id)
		input?.focus({ preventScroll: true })
		input?.scrollIntoView({ block: 'start' })
	}
</script>

<style lang="scss" src="../HousingCompare/housing.scss"></style>
<style scoped lang="scss">
	.decision-method,
	.decision-errors {
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--card);
		padding: 0 20px;
		font-size: 14px;
	}
	.decision-method summary {
		padding: 16px 0;
		color: var(--buy);
		font-weight: 650;
	}
	.decision-method p {
		color: var(--muted);
		margin-bottom: 14px;
	}
	.decision-back {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: 12px;
		color: var(--buy);
		font-size: 14px;
		text-underline-offset: 3px;
	}
	.decision-errors {
		display: none;
	}
	@media (max-width: $tablet-max) {
		.workspace-intro .decision-description {
			grid-area: 2 / 1 / 3 / -1;
			font-size: 13px;
			margin: 0;
		}
		.decision-switch {
			display: flex;
			gap: 7px;
			max-width: 700px;
			margin: auto;
			padding: 7px max(14px, var(--safe-right)) 7px max(14px, var(--safe-left));
		}
		.decision-switch button {
			flex: 1;
			display: flex;
			justify-content: center;
			align-items: center;
			gap: 7px;
			border: 0;
			border-radius: 9px;
			min-height: 44px;
			font-size: 15px;
			font-weight: 600;
			color: var(--buy);
			background: transparent;
		}
		.decision-switch button[aria-pressed='true'] {
			background: var(--buy);
			color: #fff;
		}
		.decision-errors {
			display: block;
			margin-bottom: 12px;
			padding: 12px 16px 12px 32px;
			background: #fff6ed;
			color: #793c27;
		}
	}
</style>
