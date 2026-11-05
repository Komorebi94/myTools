<template>
	<form class="inputs" autocomplete="off" aria-labelledby="assumptions-title" @submit.prevent>
		<h2 id="assumptions-title">假设</h2>

		<section class="panel">
			<h3>住多久，最后怎么处理</h3>
			<div class="year-block">
				<NumberField
					id="years"
					label="打算住几年"
					suffix="年"
					:model-value="form.years"
					hint="曲线会把每一年都算一遍。拖动滑块时，右边的结论跟着变。"
					@update:model-value="setInteger('years', $event)"
				/>
				<input
					class="year-slider"
					type="range"
					min="1"
					max="40"
					step="1"
					:value="clamp(form.years, 1, 40)"
					aria-label="打算住几年"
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
			<ChoiceGroup
				name="exitMode"
				legend="比较期末怎么处理房子"
				:model-value="form.exitMode"
				:options="exitOptions"
				@update:model-value="patch({ exitMode: $event })"
			/>
		</section>

		<section class="panel">
			<h3>买房</h3>
			<div class="fields">
				<NumberField
					id="price"
					label="房价"
					suffix="万元"
					:model-value="form.purchasePriceWan"
					@update:model-value="patch({ purchasePriceWan: $event })"
				/>
				<NumberField
					id="down"
					label="首付比例"
					suffix="%"
					:model-value="form.downPaymentPercent"
					@update:model-value="patch({ downPaymentPercent: $event })"
				/>
				<NumberField
					id="loan-years"
					label="贷款年限"
					suffix="年"
					:model-value="form.loanYears"
					hint="填 0 表示不贷款。全款时这项不参与计算。"
					@update:model-value="setInteger('loanYears', $event)"
				/>
				<NumberField
					id="mortgage-rate"
					label="贷款年利率"
					suffix="%"
					:model-value="form.mortgagePercent"
					hint="组合贷可填加权利率，利息会有少量误差。"
					@update:model-value="patch({ mortgagePercent: $event })"
				/>
			</div>
			<ChoiceGroup
				name="repayment"
				legend="还款方式"
				:model-value="form.repaymentType"
				:options="repaymentOptions"
				@update:model-value="patch({ repaymentType: $event })"
			/>
			<div class="fields">
				<NumberField
					id="tax"
					label="契税等"
					suffix="%"
					:model-value="form.purchaseTaxPercent"
					hint="按房价的比例。首套、二套不同，按你的情况填。"
					@update:model-value="patch({ purchaseTaxPercent: $event })"
				/>
				<NumberField
					id="fund"
					label="维修基金"
					suffix="万元"
					:model-value="form.maintenanceFundWan"
					@update:model-value="patch({ maintenanceFundWan: $event })"
				/>
				<NumberField
					id="agent"
					label="买方中介"
					suffix="%"
					:model-value="form.buyerAgentPercent"
					@update:model-value="patch({ buyerAgentPercent: $event })"
				/>
				<NumberField
					id="renovation"
					label="装修"
					suffix="万元"
					:model-value="form.renovationWan"
					@update:model-value="patch({ renovationWan: $event })"
				/>
				<NumberField
					id="recovery"
					label="装修卖出还能收回"
					suffix="%"
					:model-value="form.renovationRecoveryPercent"
					hint="填 0 表示装修钱卖房时收不回来。"
					@update:model-value="patch({ renovationRecoveryPercent: $event })"
				/>
				<NumberField
					id="owner-monthly"
					label="每月物业及其他"
					suffix="元"
					:model-value="form.ownerMonthly"
					hint="物业、取暖、车位管理、日常维修都可以加在这里。"
					@update:model-value="patch({ ownerMonthly: $event })"
				/>
			</div>
			<p v-if="upfrontText" class="callout">{{ upfrontText }}</p>
			<p v-if="!result.ok" class="hint">有字段超出可计算范围时，右边会列出需要改的项。</p>
		</section>

		<section class="panel">
			<h3>租房</h3>
			<div class="fields">
				<NumberField
					id="rent"
					label="当前月租"
					suffix="元"
					:model-value="form.monthlyRent"
					@update:model-value="patch({ monthlyRent: $event })"
				/>
				<NumberField
					id="rent-growth"
					label="租金每年涨跌"
					suffix="%"
					:model-value="form.rentGrowthPercent"
					@update:model-value="patch({ rentGrowthPercent: $event })"
				/>
				<NumberField
					id="deposit"
					label="押金"
					suffix="个月"
					:model-value="form.depositMonths"
					hint="期末原额退回，占用期间没有利息。"
					@update:model-value="setInteger('depositMonths', $event)"
				/>
				<NumberField
					id="renter-upfront"
					label="租房中介等一次性"
					suffix="元"
					:model-value="form.renterUpfront"
					@update:model-value="patch({ renterUpfront: $event })"
				/>
			</div>
		</section>

		<section class="panel">
			<h3>存款和房价</h3>
			<ChoiceGroup
				name="savings"
				legend="拿来比较的存款"
				:model-value="form.savingsMode"
				:options="savingsOptions"
				@update:model-value="onSavingsMode"
			/>
			<div v-if="form.savingsMode === 'custom'" class="fields">
				<NumberField
					id="savings"
					label="存款"
					suffix="万元"
					:model-value="form.savingsWan"
					hint="必须不少于买房前期现金。"
					@update:model-value="patch({ savingsWan: $event })"
				/>
			</div>
			<div class="fields">
				<NumberField
					id="yield"
					label="存款或理财年化"
					suffix="%"
					:model-value="form.investmentPercent"
					hint="货基、存款或你真正拿得到的稳健收益。两边用同一个数。"
					@update:model-value="patch({ investmentPercent: $event })"
				/>
				<NumberField
					id="growth"
					label="房价每年涨跌"
					suffix="%"
					:model-value="form.priceGrowthPercent"
					hint="这是假设，不是预测。填 0 就是十年后还值买入价。"
					@update:model-value="patch({ priceGrowthPercent: $event })"
				/>
			</div>
			<ChipGroup
				label="房价每年涨跌快捷值"
				:value="form.priceGrowthPercent"
				:options="growthOptions"
				:format="formatGrowth"
				@change="patch({ priceGrowthPercent: $event })"
			/>
			<div class="fields">
				<NumberField
					id="selling-cost"
					label="卖出成本"
					suffix="%"
					:model-value="form.sellingCostPercent"
					hint="中介费、增值税、个税都估在这里。满五唯一通常更低；不满年限把税率加上。"
					@update:model-value="patch({ sellingCostPercent: $event })"
				/>
			</div>
		</section>

		<details class="panel details">
			<summary>更多假设</summary>
			<div class="fields">
				<NumberField
					id="other-purchase"
					label="其他购房一次性"
					suffix="万元"
					:model-value="form.otherPurchaseWan"
					@update:model-value="patch({ otherPurchaseWan: $event })"
				/>
				<NumberField
					id="owner-growth"
					label="持有成本每年涨跌"
					suffix="%"
					:model-value="form.ownerCostGrowthPercent"
					@update:model-value="patch({ ownerCostGrowthPercent: $event })"
				/>
				<NumberField
					id="buyer-saving"
					label="买房每月节省"
					suffix="元"
					:model-value="form.buyerMonthlySaving"
					hint="住房贷款利息个税抵扣等。没有就填 0。"
					@update:model-value="patch({ buyerMonthlySaving: $event })"
				/>
				<NumberField
					id="renter-extra"
					label="租房每月其他"
					suffix="元"
					:model-value="form.renterMonthlyExtra"
					@update:model-value="patch({ renterMonthlyExtra: $event })"
				/>
				<NumberField
					id="renter-saving"
					label="租房每月节省"
					suffix="元"
					:model-value="form.renterMonthlySaving"
					hint="住房租金个税抵扣等。没有就填 0。"
					@update:model-value="patch({ renterMonthlySaving: $event })"
				/>
				<NumberField
					id="move-years"
					label="平均几年换一次租"
					suffix="年"
					:model-value="form.rentMoveYears"
					hint="填 0 表示比较期内不换租。每次换租按当时 1 个月租金计。"
					@update:model-value="setInteger('rentMoveYears', $event)"
				/>
			</div>
		</details>
	</form>
</template>

<script setup>
	import { computed } from 'vue'
	import { formatMoney } from '@/utils/housingFormat'
	import { toCompareInput } from '@/utils/housingForm'
	import { projectPurchase } from '@/utils/housingCompare'
	import ChipGroup from './ChipGroup.vue'
	import ChoiceGroup from './ChoiceGroup.vue'
	import NumberField from './NumberField.vue'

	const props = defineProps({
		form: { type: Object, required: true },
		result: { type: Object, required: true }
	})

	const emit = defineEmits(['update:form'])

	const yearOptions = [5, 10, 15, 20, 30]
	const growthOptions = [-2, 0, 2, 4]
	const exitOptions = [
		{ value: 'sell', label: '卖出变现', hint: '扣掉中介和税费，比的是到手的钱' },
		{ value: 'hold', label: '继续持有', hint: '按市值减贷款，先不扣卖出费用' }
	]
	const repaymentOptions = [
		{ value: 'equal-payment', label: '等额本息', hint: '月供固定' },
		{ value: 'equal-principal', label: '等额本金', hint: '前期月供更高，总利息更少' }
	]
	const savingsOptions = [
		{ value: 'auto', label: '刚好够前期支出', hint: '首付、税费、装修花完，账户从零开始' },
		{ value: 'custom', label: '自定义存款', hint: '多出来的钱，两边都按同一收益率理财' }
	]

	const preview = computed(() => projectPurchase(toCompareInput(props.form)))
	const upfrontText = computed(() => (preview.value ? describeUpfront(preview.value) : ''))

	function patch(partial) {
		emit('update:form', { ...props.form, ...partial })
	}

	function setInteger(key, value) {
		patch({ [key]: Math.round(value) })
	}

	function onSavingsMode(value) {
		if (value === 'custom' && props.form.savingsWan <= 0 && preview.value) {
			emit('update:form', {
				...props.form,
				savingsMode: 'custom',
				savingsWan: Math.round(preview.value.upfront) / 10000
			})
			return
		}
		patch({ savingsMode: value })
	}

	function formatYears(value) {
		return `${value} 年`
	}

	function formatGrowth(value) {
		return `${value > 0 ? '+' : ''}${value}%`
	}

	function clamp(value, min, max) {
		if (!Number.isFinite(value)) return min
		return Math.min(max, Math.max(min, value))
	}

	function describeUpfront(purchase) {
		const parts = [
			{ label: '首付', value: purchase.downPayment },
			{ label: '契税等', value: purchase.purchaseTax },
			{ label: '维修基金', value: purchase.maintenanceFund },
			{ label: '中介', value: purchase.buyerAgent },
			{ label: '其他', value: purchase.otherPurchaseCost },
			{ label: '装修', value: purchase.renovationCost }
		].filter((part) => part.value > 0)
		const detail = parts.map((part) => `${part.label} ${formatMoney(part.value)}`).join('、')
		return `前期现金 ${formatMoney(purchase.upfront)}（${detail || '没有额外费用'}），贷款 ${formatMoney(purchase.loanAmount)}。`
	}
</script>
