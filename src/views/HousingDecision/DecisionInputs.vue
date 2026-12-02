<template>
	<form class="decision-inputs" aria-labelledby="decision-inputs-title" @submit.prevent>
		<header class="input-heading">
			<span class="input-icon"><HousingIcon name="sliders" :size="20" /></span>
			<h2 id="decision-inputs-title">测算参数</h2>
		</header>
		<div class="basic-settings">
			<fieldset class="loan-mode">
				<legend id="decision-loan-heading" tabindex="-1">房贷余额录入方式</legend>
				<div class="mode-options">
					<label
						v-for="option in loanModes"
						:key="option.value"
						:class="{ selected: form.loanInputMode === option.value }"
					>
						<input
							class="sr-only"
							type="radio"
							name="decision-loan-mode"
							:value="option.value"
							:checked="form.loanInputMode === option.value"
							@change="set('loanInputMode', option.value)"
						/>
						{{ option.label }}
					</label>
				</div>
			</fieldset>
			<div class="field-grid">
				<NumberField
					id="decision-currentPriceWan"
					label="房屋当前市价"
					suffix="万元"
					:model-value="form.currentPriceWan"
					@update:model-value="set('currentPriceWan', $event)"
				/>
				<NumberField
					v-if="!historyMode"
					id="decision-principalWan"
					label="剩余贷款本金"
					suffix="万元"
					:model-value="form.principalWan"
					@update:model-value="set('principalWan', $event)"
				/>
				<div v-else class="principal-estimate">
					<label for="decision-derived-principal">推算剩余贷款本金</label>
					<output
						id="decision-derived-principal"
						for="decision-originalPriceWan decision-downPaymentWan decision-repaidPrincipalWan"
					>
						{{
							principalWan === null
								? '待核对'
								: principalWan.toLocaleString('zh-CN', {
										maximumFractionDigits: 4
									}) + ' 万元'
						}}
					</output>
				</div>
			</div>
			<div v-if="historyMode" class="field-grid">
				<NumberField
					v-for="field in historyFields"
					:id="'decision-' + field.key"
					:key="field.key"
					:label="field.label"
					suffix="万元"
					:hint="field.hint"
					:model-value="form[field.key]"
					@update:model-value="set(field.key, $event)"
				/>
				<div class="parameter-field">
					<label for="decision-paidInterestWan">已付利息（选填）</label>
					<div class="parameter-control">
						<input
							id="decision-paidInterestWan"
							v-model="interestDraft"
							inputmode="decimal"
							autocomplete="off"
							enterkeyhint="done"
							aria-describedby="decision-interest-unit"
							@input="interestError = ''"
							@blur="commitInterest"
							@keydown.enter.prevent="$event.currentTarget.blur()"
						/>
						<span id="decision-interest-unit" class="parameter-unit">万元</span>
					</div>
					<p v-if="interestError" class="parameter-error" role="alert">
						{{ interestError }}
					</p>
				</div>
			</div>
			<div class="field-grid">
				<NumberField
					v-for="field in livingFields"
					:id="'decision-' + field.key"
					:key="field.key"
					:label="field.label"
					:suffix="field.unit"
					:model-value="form[field.key]"
					@update:model-value="set(field.key, $event)"
				/>
			</div>
			<p v-if="principalWan === 0" class="paid-off">全款或房贷已结清，两种方案均无月供。</p>
			<div class="year-setting">
				<label for="decision-years">比较年限</label>
				<output for="decision-years">{{ form.years }} 年</output>
				<input
					id="decision-years"
					type="range"
					min="1"
					max="40"
					step="1"
					:value="form.years"
					:aria-valuetext="form.years + ' 年'"
					@input="set('years', $event.target.valueAsNumber)"
				/>
			</div>
		</div>

		<details v-for="group in visibleGroups" :key="group.key" :open="group.key === 'loan'">
			<summary>
				<HousingIcon :name="group.icon" :size="17" />
				{{ group.key === 'sale' && historyMode ? '卖房费用' : group.title }}
				<HousingIcon class="chevron" name="chevron-down" :size="16" />
			</summary>
			<div class="field-grid group-fields">
				<NumberField
					v-for="field in group.fields"
					:id="'decision-' + field.key"
					:key="field.key"
					:label="field.label"
					:suffix="field.unit"
					:hint="field.hint"
					:signed="field.signed"
					:model-value="form[field.key]"
					@update:model-value="set(field.key, $event)"
				/>
				<NumberField
					v-if="group.key === 'sale' && !historyMode"
					id="decision-originalPriceWan"
					label="历史买入总价"
					suffix="万元"
					hint="选填，填 0 跳过。"
					:model-value="form.originalPriceWan"
					@update:model-value="set('originalPriceWan', $event)"
				/>
				<label v-if="group.key === 'loan'" class="repayment" for="decision-repaymentType">
					还款方式
					<select
						id="decision-repaymentType"
						:value="form.repaymentType"
						@change="set('repaymentType', $event.target.value)"
					>
						<option value="equal-payment">等额本息</option>
						<option value="equal-principal">等额本金</option>
					</select>
				</label>
			</div>
		</details>
	</form>
</template>

<script setup>
	import { computed, ref, watch } from 'vue'
	import { getDecisionPrincipalWan } from '@/utils/housingDecision'
	import { parseDecimal } from '@/utils/housingFormat'
	import HousingIcon from '@/views/HousingCompare/components/HousingIcon.vue'
	import NumberField from '@/views/HousingCompare/components/NumberField.vue'

	const props = defineProps({ form: { type: Object, required: true } })
	const emit = defineEmits(['update:form'])

	const loanModes = [
		{ value: 'balance', label: '填写银行余额' },
		{ value: 'history', label: '填写购房和还款记录' }
	]
	const historyFields = [
		{ key: 'originalPriceWan', label: '房屋买入总价' },
		{ key: 'downPaymentWan', label: '已付首付' },
		{
			key: 'repaidPrincipalWan',
			label: '累计已还本金',
			hint: '含提前还本。请按账单中的本金项合计，月供中的利息另填。'
		}
	]
	const livingFields = [
		{ key: 'monthlyRent', label: '卖房后月租', unit: '元' },
		{ key: 'ownerMonthly', label: '每月持有成本', unit: '元' }
	]

	const groups = [
		{
			key: 'loan',
			title: '月供与剩余还款期数',
			icon: 'wallet',
			fields: [
				{ key: 'loanMonths', label: '剩余还款期数', unit: '个月' },
				{ key: 'mortgagePercent', label: '房贷年利率', unit: '%' },
				{ key: 'settlementFee', label: '现在提前结清费用', unit: '元' }
			]
		},
		{
			key: 'sale',
			title: '卖房费用与买入价',
			icon: 'home',
			fields: [
				{ key: 'saleCostPercent', label: '现在卖房费率', unit: '%' },
				{ key: 'laterSaleCostPercent', label: '期末卖房费率', unit: '%' }
			]
		},
		{
			key: 'rent',
			title: '租房与资金收益',
			icon: 'key',
			fields: [
				{ key: 'depositMonths', label: '租房押金', unit: '个月' },
				{
					key: 'moveCost',
					label: '搬家与中介费',
					unit: '元',
					hint: '卖房后租房的一次性支出。'
				},
				{ key: 'rentGrowthPercent', label: '租金年涨跌幅', unit: '%', signed: true },
				{ key: 'investmentPercent', label: '资金年化收益率', unit: '%', signed: true }
			]
		}
	]

	const historyMode = computed(() => props.form.loanInputMode === 'history')
	const principalWan = computed(() => getDecisionPrincipalWan(props.form))
	const visibleGroups = computed(() =>
		groups.filter((group) => group.key !== 'loan' || principalWan.value > 0)
	)
	const interestDraft = ref('')
	const interestError = ref('')

	watch(
		[() => props.form.paidInterestWan, historyMode],
		([value]) => {
			interestDraft.value = String(value ?? '')
			interestError.value = ''
		},
		{ immediate: true }
	)

	function commitInterest() {
		const text = interestDraft.value.trim()
		const value = text === '' ? null : parseDecimal(text)
		if (text !== '' && (value === null || value < 0)) {
			interestDraft.value = String(props.form.paidInterestWan ?? '')
			interestError.value = '请输入非负金额，或留空。已恢复原值。'
			return
		}
		interestDraft.value = String(value ?? '')
		interestError.value = ''
		set('paidInterestWan', value)
	}

	function set(key, value) {
		emit('update:form', { ...props.form, [key]: value })
	}
</script>

<style scoped>
	.decision-inputs {
		min-width: 0;
		color: var(--ink, #21372d);
		border: 1px solid var(--line, #dce2d7);
		border-radius: 16px;
		background: var(--card, #fff);
	}
	.input-heading,
	summary {
		display: flex;
		align-items: center;
		gap: 9px;
		padding-inline: 18px;
	}
	.input-heading {
		padding-block: 17px;
		border-bottom: 1px solid var(--line, #dce2d7);
	}
	.input-icon {
		display: grid;
		width: 32px;
		height: 32px;
		place-items: center;
		border-radius: 8px;
		background: #e9f1e6;
		color: var(--buy, #29664f);
	}
	h2 {
		font-size: 18px;
		line-height: 1.35;
	}
	.basic-settings {
		display: grid;
		gap: 15px;
		padding: 16px 18px 9px;
	}
	.loan-mode {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.loan-mode legend,
	.principal-estimate label {
		display: block;
		font-size: 13px;
		font-weight: 550;
		line-height: 1.45;
	}
	.mode-options {
		display: flex;
		gap: 3px;
		margin-top: 6px;
		padding: 3px;
		border-radius: 9px;
		background: #edf2ea;
	}
	.mode-options label {
		display: grid;
		flex: 1 1 auto;
		place-items: center;
		min-height: 44px;
		padding: 3px 2px;
		border: 1px solid transparent;
		border-radius: 7px;
		color: var(--muted, #596b60);
		font-size: 13px;
		line-height: 1.35;
		text-align: center;
		cursor: pointer;
	}
	.mode-options label.selected {
		border-color: var(--line, #dce2d7);
		background: #fff;
		color: var(--buy, #29664f);
		font-weight: 650;
	}
	.mode-options label:focus-within {
		outline: 2px solid var(--focus, #287554);
	}
	.principal-estimate output {
		display: flex;
		align-items: center;
		min-height: 44px;
		margin-top: 6px;
		padding: 5px 9px;
		border-radius: 8px;
		background: #e9f1e6;
		color: var(--buy, #29664f);
		font-size: 15px;
		font-weight: 650;
		overflow-wrap: anywhere;
	}
	.field-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14px 10px;
		align-items: start;
	}
	.field-grid > :last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}
	.year-setting {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
	}
	.year-setting output {
		font-size: 15px;
		font-weight: 650;
		color: var(--buy, #29664f);
	}
	.year-setting input {
		grid-column: 1 / -1;
		width: 100%;
		height: 44px;
		accent-color: var(--buy, #29664f);
		cursor: pointer;
	}
	details {
		border-top: 1px solid var(--line, #dce2d7);
	}
	summary {
		min-height: 50px;
		font-size: 14px;
		font-weight: 600;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary svg {
		color: var(--buy, #29664f);
	}
	.chevron {
		margin-left: auto;
	}
	details[open] > summary .chevron {
		transform: rotate(180deg);
	}
	.group-fields {
		padding: 0 18px 18px;
	}
	.repayment,
	.year-setting label,
	:deep(.parameter-field label) {
		display: block;
		color: var(--ink, #21372d);
		font-size: 13px;
		font-weight: 550;
		line-height: 1.45;
	}
	select,
	:deep(.parameter-control) {
		display: flex;
		align-items: center;
		gap: 3px;
		width: 100%;
		min-width: 0;
		min-height: 44px;
		margin-top: 6px;
		padding: 0 9px;
		border: 1px solid var(--line, #dce2d7);
		border-radius: 8px;
		background: #fbfcfa;
	}
	select,
	:deep(.parameter-control input) {
		color: var(--ink, #21372d);
		font: inherit;
		font-size: 16px;
		font-weight: 550;
	}
	:deep(.parameter-control input) {
		flex: 1;
		width: 0;
		min-width: 0;
		height: 42px;
		border: 0;
		outline: none;
		background: transparent;
	}
	:deep(.parameter-control:focus-within),
	select:focus,
	summary:focus,
	.year-setting input:focus {
		outline: 2px solid var(--focus, #287554);
		outline-offset: 1px;
	}
	:deep(.parameter-unit),
	:deep(.parameter-hint),
	:deep(.parameter-error),
	.paid-off {
		color: var(--muted, #596b60);
		font-size: 12px;
		line-height: 1.5;
	}
	:deep(.parameter-hint),
	:deep(.parameter-error) {
		margin: 5px 0 0;
	}
	:deep(.parameter-error) {
		color: #963c2f;
	}
	.paid-off {
		margin: 0;
		color: var(--buy, #29664f);
	}
</style>
