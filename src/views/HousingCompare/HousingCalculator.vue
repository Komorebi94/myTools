<template>
	<div class="housing-compare">
		<header class="site-bar">
			<div class="page-width bar-inner">
				<div class="wordmark">
					<span class="brand-icon"><HousingIcon name="buildings" :size="25" /></span>
					居住账本
				</div>
				<div class="bar-actions">
					<RouterLink
						class="method-link phone-preview-link"
						:to="{ name: 'HousingCompare', query: { preview: 'mobile' } }"
					>
						<HousingIcon name="phone" :size="16" />手机预览
					</RouterLink>
					<button v-if="result.ok" class="method-link" type="button" @click="showMethod">
						<HousingIcon name="book" :size="17" />计算说明
					</button>
				</div>
			</div>
		</header>

		<main class="page-width workspace">
			<div class="workspace-intro">
				<div>
					<h1>
						<span class="handset-mark"><HousingIcon name="buildings" :size="21" /></span
						>租房买房计算器
					</h1>
					<p class="intro-description">
						用同一笔起始资金，比较两种居住方式的期末净资产。
					</p>
					<p class="scenario-summary">
						房价 {{ form.purchasePriceWan.toLocaleString('zh-CN') }} 万元 · 月租
						{{ form.monthlyRent.toLocaleString('zh-CN') }} 元 · 首付
						{{ form.downPaymentPercent }}%
					</p>
					<RouterLink class="decision-entry" :to="{ name: 'HousingDecision' }"
						>已买房？算算现在卖还是继续持有 →</RouterLink
					>
				</div>
				<button type="button" class="reset-button" @click="resetExample">
					<HousingIcon name="rotate" :size="16" />恢复示例
				</button>
			</div>

			<div ref="columns" class="workspace-grid" :data-view="view">
				<div id="housing-inputs" tabindex="-1" class="input-column">
					<InputPanel :key="resetCount" v-model:form="form" :result="result" />
				</div>
				<div id="housing-results" tabindex="-1" class="result-column">
					<template v-if="result.ok">
						<ComparisonOverview :data="result.data" />
						<ResultPanel ref="detailsPanel" :data="result.data" />
					</template>
					<section v-else class="invalid-result" role="alert">
						<HousingIcon name="info" :size="24" />
						<div>
							<h2>请检查测算参数</h2>
							<ul>
								<li v-for="error in result.errors" :key="error">{{ error }}</li>
							</ul>
							<button type="button" class="edit-errors" @click="selectView('inputs')">
								调整参数 <HousingIcon name="arrow-right" :size="16" />
							</button>
						</div>
					</section>
				</div>
			</div>
		</main>
		<div class="mobile-action-bar" aria-label="测算视图">
			<div class="mobile-action-inner">
				<div v-if="result.ok" class="mobile-outcome">
					<span>{{ form.years }} 年后净资产对比</span>
					<strong v-if="result.data.terminal.leader === 'tie'">两种方案基本打平</strong>
					<strong v-else
						>{{ result.data.terminal.leader === 'buy' ? '买房' : '租房' }}多
						{{ formatMoney(Math.abs(result.data.terminal.advantage)) }}</strong
					>
				</div>
				<div v-else class="mobile-outcome"><strong>请检查测算参数</strong></div>
				<button
					type="button"
					:aria-controls="view === 'inputs' ? 'housing-results' : 'housing-inputs'"
					@click="selectView(view === 'inputs' ? 'results' : 'inputs')"
				>
					<HousingIcon :name="view === 'inputs' ? 'chart' : 'sliders'" :size="18" />
					{{ view === 'inputs' ? '查看结果' : '调整参数' }}
				</button>
			</div>
		</div>
	</div>
</template>

<script setup>
	import { computed, nextTick, ref, watch } from 'vue'
	import { usePageBodyClass } from '@/composables/usePageBodyClass'
	import { compareHousing } from '@/utils/housingCompare'
	import { formatMoney } from '@/utils/housingFormat'
	import { defaultForm, loadForm, saveForm, toCompareInput } from '@/utils/housingForm'
	import ComparisonOverview from './components/ComparisonOverview.vue'
	import HousingIcon from './components/HousingIcon.vue'
	import InputPanel from './components/InputPanel.vue'
	import ResultPanel from './components/ResultPanel.vue'

	usePageBodyClass('housing-page-active')

	const form = ref(loadForm())
	const result = computed(() => compareHousing(toCompareInput(form.value)))
	const view = ref('inputs')
	const columns = ref(null)
	const detailsPanel = ref(null)
	const resetCount = ref(0)

	watch(form, saveForm, { immediate: true })

	async function selectView(nextView) {
		view.value = nextView
		await nextTick()
		const panel = columns.value.querySelector(
			nextView === 'inputs' ? '#housing-inputs' : '#housing-results'
		)
		panel.focus({ preventScroll: true })
		window.scrollTo({ top: 0 })
	}

	async function showMethod() {
		view.value = 'results'
		await nextTick()
		detailsPanel.value?.openMethod()
	}

	function resetExample() {
		form.value = defaultForm()
		resetCount.value++
	}
</script>

<style lang="scss" src="./housing.scss"></style>
