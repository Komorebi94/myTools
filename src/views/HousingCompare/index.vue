<template>
	<div class="housing-compare">
		<header class="hero">
			<div>
				<p class="eyebrow">同一笔钱，两种住法</p>
				<h1>租房买房比较器</h1>
				<p class="lede">
					用期末净资产比较，而不是只看月供和房租谁低。房价涨跌、贷款利息、装修、税费、押金和存款收益放在同一条时间线上，并算出房价跌到哪里两边打平。
				</p>
				<ul class="factors">
					<li>房价涨跌</li>
					<li>房租和涨幅</li>
					<li>贷款利息</li>
					<li>装修残值</li>
					<li>税费中介</li>
					<li>存款收益</li>
					<li>换租成本</li>
					<li>跌到多少打平</li>
				</ul>
			</div>
			<button type="button" class="ghost" @click="resetExample">恢复示例</button>
		</header>
		<p class="example-note">
			打开时填的是一套示例：300 万的房子、月租 6500、首付三成、贷款 3.5%、理财年化
			2%、房价不涨不跌、住 10 年。按你的数字改。
		</p>
		<div class="layout">
			<InputPanel :form="form" :result="result" @update:form="replaceForm" />
			<ResultPanel :result="result" />
		</div>
		<div
			class="mobile-verdict"
			:aria-hidden="true"
			:data-leader="result.ok ? result.data.terminal.leader : undefined"
		>
			<template v-if="result.ok">
				<span>{{ verdictTitle(result.data.terminal.leader) }}</span>
				<strong>{{ formatMoney(Math.abs(result.data.terminal.advantage)) }}</strong>
			</template>
			<span v-else>请修正输入</span>
		</div>
	</div>
</template>

<script setup>
	import { computed, reactive, watch } from 'vue'
	import { usePageBodyClass } from '@/composables/usePageBodyClass'
	import { compareHousing } from '@/utils/housingCompare'
	import { defaultForm, loadForm, saveForm, toCompareInput } from '@/utils/housingForm'
	import { formatMoney } from '@/utils/housingFormat'
	import { verdictTitle } from '@/utils/housingNarration'
	import InputPanel from './components/InputPanel.vue'
	import ResultPanel from './components/ResultPanel.vue'

	usePageBodyClass('housing-page-active')

	const form = reactive(loadForm())
	const result = computed(() => compareHousing(toCompareInput(form)))

	watch(
		form,
		() => {
			saveForm({ ...form })
		},
		{ deep: true, immediate: true }
	)

	function replaceForm(next) {
		Object.assign(form, next)
	}

	function resetExample() {
		Object.assign(form, defaultForm())
	}
</script>

<style lang="scss" src="./housing.scss"></style>
