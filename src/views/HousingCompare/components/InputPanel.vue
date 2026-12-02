<template>
	<form
		class="assumptions"
		autocomplete="off"
		aria-labelledby="assumptions-title"
		@submit.prevent
	>
		<header class="assumptions-heading">
			<span class="assumptions-icon"><HousingIcon name="sliders" :size="21" /></span>
			<h2 id="assumptions-title">测算参数</h2>
		</header>

		<div v-if="!result.ok" class="assumptions-errors" role="status">
			<p>请调整以下参数</p>
			<ul>
				<li v-for="message in result.errors" :key="message">{{ message }}</li>
			</ul>
		</div>

		<details class="parameter-group" open>
			<summary>
				<HousingIcon name="calendar" :size="18" />
				基础参数
				<HousingIcon class="group-chevron" name="chevron-down" :size="16" />
			</summary>
			<div class="parameter-body">
				<div class="year-setting">
					<div class="year-heading">
						<label for="years">计划居住年限</label>
						<NumberField
							id="years"
							label="计划居住年限"
							suffix="年"
							hide-label
							:model-value="form.years"
							@update:model-value="setInteger('years', $event)"
						/>
					</div>
					<input
						class="housing-year-range"
						type="range"
						min="1"
						max="40"
						step="1"
						:value="sliderYears"
						:style="{ '--range-progress': ((sliderYears - 1) / 39) * 100 + '%' }"
						aria-label="调整居住年限"
						:aria-valuetext="sliderYears + ' 年'"
						@input="setInteger('years', Number($event.target.value))"
					/>
					<ChipGroup
						label="快捷年数"
						:value="form.years"
						:options="yearOptions"
						:format="formatYears"
						@change="setInteger('years', $event)"
					/>
				</div>
				<div class="parameter-fields">
					<NumberField
						v-for="field in basicFields"
						:id="field.id"
						:key="field.key"
						:label="field.label"
						:suffix="field.unit"
						:model-value="form[field.key]"
						@update:model-value="patch({ [field.key]: $event })"
					/>
				</div>
				<ChoiceGroup
					name="exitMode"
					legend="期末房产处理"
					:model-value="form.exitMode"
					:options="exitOptions"
					@update:model-value="patch({ exitMode: $event })"
				/>
			</div>
		</details>

		<details v-for="group in costGroups" :key="group.id" class="parameter-group">
			<summary>
				<HousingIcon :name="group.icon" :size="18" />
				{{ group.title }}
				<HousingIcon class="group-chevron" name="chevron-down" :size="16" />
			</summary>
			<div class="parameter-body">
				<ChoiceGroup
					v-if="group.id === 'purchase'"
					name="repayment"
					legend="还款方式"
					:model-value="form.repaymentType"
					:options="repaymentOptions"
					@update:model-value="patch({ repaymentType: $event })"
				/>
				<div class="parameter-fields">
					<NumberField
						v-for="field in group.fields"
						:id="field.id"
						:key="field.key"
						:label="field.label"
						:suffix="field.unit"
						:hint="field.hint"
						:signed="field.signed"
						:model-value="form[field.key]"
						@update:model-value="
							patch({ [field.key]: field.integer ? Math.round($event) : $event })
						"
					/>
				</div>
				<p v-if="group.id === 'purchase' && upfrontText" class="upfront-estimate">
					{{ upfrontText }}
				</p>
			</div>
		</details>

		<details class="parameter-group">
			<summary>
				<HousingIcon name="trend" :size="18" />
				房价与投资
				<HousingIcon class="group-chevron" name="chevron-down" :size="16" />
			</summary>
			<div class="parameter-body">
				<ChoiceGroup
					name="savings"
					legend="初始存款"
					:model-value="form.savingsMode"
					:options="savingsOptions"
					@update:model-value="onSavingsMode"
				/>
				<NumberField
					v-if="form.savingsMode === 'custom'"
					id="savings"
					label="可用存款"
					suffix="万元"
					hint="须覆盖买房的前期支出。"
					:model-value="form.savingsWan"
					@update:model-value="patch({ savingsWan: $event })"
				/>
				<NumberField
					id="yield"
					label="存款或理财年化收益率"
					suffix="%"
					signed
					hint="买房和租房使用同一收益率。"
					:model-value="form.investmentPercent"
					@update:model-value="patch({ investmentPercent: $event })"
				/>
				<div class="growth-setting">
					<NumberField
						id="growth"
						label="房价年涨跌"
						suffix="%"
						signed
						hint="填 0 表示期末房价等于买入价。"
						:model-value="form.priceGrowthPercent"
						@update:model-value="patch({ priceGrowthPercent: $event })"
					/>
					<ChipGroup
						label="房价年涨跌快捷值"
						:value="form.priceGrowthPercent"
						:options="growthOptions"
						:format="formatGrowth"
						@change="patch({ priceGrowthPercent: $event })"
					/>
				</div>
			</div>
		</details>
	</form>
</template>

<script setup>
	import { computed } from 'vue'
	import { projectPurchase } from '@/utils/housingCompare'
	import { formatMoney } from '@/utils/housingFormat'
	import { toCompareInput } from '@/utils/housingForm'
	import ChipGroup from './ChipGroup.vue'
	import ChoiceGroup from './ChoiceGroup.vue'
	import HousingIcon from './HousingIcon.vue'
	import NumberField from './NumberField.vue'

	const props = defineProps({
		form: { type: Object, required: true },
		result: { type: Object, required: true }
	})
	const emit = defineEmits(['update:form'])

	const yearOptions = [5, 10, 15, 20, 30]
	const growthOptions = [-2, 0, 2, 4]
	const exitOptions = [
		{ value: 'sell', label: '卖出变现', hint: '卖出时扣除税费和中介等成本。' },
		{ value: 'hold', label: '继续持有', hint: '按房屋市值减去剩余贷款计算。' }
	]
	const repaymentOptions = [
		{ value: 'equal-payment', label: '等额本息', hint: '每月还款额固定。' },
		{ value: 'equal-principal', label: '等额本金', hint: '前期还款较多，月供逐月递减。' }
	]
	const savingsOptions = [
		{
			value: 'auto',
			label: '按前期支出',
			hint: '初始存款取首付、税费和装修等前期支出的总额。'
		},
		{ value: 'custom', label: '自定义存款', hint: '两种方案都从这笔存款出发。' }
	]

	const basicFields = [
		{ id: 'price', key: 'purchasePriceWan', label: '房屋总价', unit: '万元' },
		{ id: 'rent', key: 'monthlyRent', label: '当前月租', unit: '元' },
		{ id: 'down', key: 'downPaymentPercent', label: '首付比例', unit: '%' },
		{ id: 'mortgage-rate', key: 'mortgagePercent', label: '贷款年利率', unit: '%' }
	]
	const purchaseFields = [
		{
			id: 'loan-years',
			key: 'loanYears',
			label: '贷款年限',
			unit: '年',
			integer: true,
			hint: '全款购房可填 0。'
		},
		{
			id: 'tax',
			key: 'purchaseTaxPercent',
			label: '契税等税率',
			unit: '%',
			hint: '按房屋总价计。'
		},
		{ id: 'fund', key: 'maintenanceFundWan', label: '维修基金', unit: '万元' },
		{ id: 'agent', key: 'buyerAgentPercent', label: '买方中介费率', unit: '%' },
		{ id: 'renovation', key: 'renovationWan', label: '装修费用', unit: '万元' },
		{ id: 'recovery', key: 'renovationRecoveryPercent', label: '装修残值比例', unit: '%' },
		{ id: 'other-purchase', key: 'otherPurchaseWan', label: '其他购房费用', unit: '万元' },
		{
			id: 'owner-monthly',
			key: 'ownerMonthly',
			label: '每月持有成本',
			unit: '元',
			hint: '含物业、取暖、车位管理和日常维修。'
		},
		{
			id: 'owner-growth',
			key: 'ownerCostGrowthPercent',
			label: '持有成本年涨跌',
			unit: '%',
			signed: true
		},
		{
			id: 'buyer-saving',
			key: 'buyerMonthlySaving',
			label: '买房每月节省',
			unit: '元',
			hint: '如房贷利息个税抵扣。'
		},
		{
			id: 'selling-cost',
			key: 'sellingCostPercent',
			label: '卖出成本比例',
			unit: '%',
			hint: '含卖出时的税费、中介等费用。'
		}
	]
	const rentFields = [
		{
			id: 'rent-growth',
			key: 'rentGrowthPercent',
			label: '租金年涨跌',
			unit: '%',
			signed: true
		},
		{
			id: 'deposit',
			key: 'depositMonths',
			label: '押金',
			unit: '个月',
			integer: true,
			hint: '期末原额退回。'
		},
		{
			id: 'renter-upfront',
			key: 'renterUpfront',
			label: '一次性费用',
			unit: '元',
			hint: '含租房中介等费用。'
		},
		{ id: 'renter-extra', key: 'renterMonthlyExtra', label: '每月其他费用', unit: '元' },
		{
			id: 'renter-saving',
			key: 'renterMonthlySaving',
			label: '租房每月节省',
			unit: '元',
			hint: '如住房租金个税抵扣。'
		},
		{
			id: 'move-years',
			key: 'rentMoveYears',
			label: '平均换租间隔',
			unit: '年',
			integer: true,
			hint: '填 0 表示不换租。每次费用按当时 1 个月房租计。'
		}
	]
	const costGroups = [
		{ id: 'purchase', title: '购房与贷款', icon: 'home', fields: purchaseFields },
		{ id: 'rent', title: '租房开支', icon: 'key', fields: rentFields }
	]

	const sliderYears = computed(() => Math.min(40, Math.max(1, props.form.years)))
	const preview = computed(() => projectPurchase(toCompareInput(props.form)))
	const upfrontText = computed(() => {
		const purchase = preview.value
		if (!purchase) return ''
		const parts = [
			{ label: '首付', value: purchase.downPayment },
			{ label: '契税等', value: purchase.purchaseTax },
			{ label: '维修基金', value: purchase.maintenanceFund },
			{ label: '中介', value: purchase.buyerAgent },
			{ label: '其他', value: purchase.otherPurchaseCost },
			{ label: '装修', value: purchase.renovationCost }
		].filter((part) => part.value > 0)
		const detail = parts.map((part) => part.label + ' ' + formatMoney(part.value)).join('、')
		return `前期现金 ${formatMoney(purchase.upfront)}（${detail || '无额外费用'}），贷款 ${formatMoney(purchase.loanAmount)}。`
	})

	function patch(partial) {
		emit('update:form', { ...props.form, ...partial })
	}

	function setInteger(key, value) {
		patch({ [key]: Math.round(value) })
	}

	function onSavingsMode(value) {
		if (value === 'custom' && props.form.savingsWan <= 0 && preview.value) {
			patch({ savingsMode: value, savingsWan: Math.round(preview.value.upfront) / 10000 })
			return
		}
		patch({ savingsMode: value })
	}

	function formatYears(value) {
		return value + ' 年'
	}

	function formatGrowth(value) {
		return (value > 0 ? '+' : '') + value + '%'
	}
</script>

<style lang="scss" src="./inputs.scss"></style>
