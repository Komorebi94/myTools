<template>
	<details class="liquidity-inputs">
		<summary><HousingIcon name="wallet" :size="17" />家庭现金周转</summary>
		<div class="budget-settings">
			<label class="enable">
				<input
					type="checkbox"
					:checked="form.showLiquidity"
					@change="set('showLiquidity', $event.target.checked)"
				/>
				测算持有或转租期间是否需要补钱
			</label>
			<template v-if="form.showLiquidity">
				<NumberField
					id="decision-startingCashWan"
					label="今天可动用的现金"
					suffix="万元"
					hint="填房屋以外可用于周转的资金。"
					:model-value="form.startingCashWan"
					@update:model-value="set('startingCashWan', $event)"
				/>
				<NumberField
					id="decision-monthlyBudget"
					label="每月可用于住房的结余"
					suffix="元"
					hint="税后收入减去非住房支出。月供、租金及本表已列的费用由测算另行扣除。"
					signed
					:model-value="form.monthlyBudget"
					@update:model-value="set('monthlyBudget', $event)"
				/>
			</template>
		</div>
	</details>
</template>

<script setup>
	import HousingIcon from '../HousingCompare/components/HousingIcon.vue'
	import NumberField from '../HousingCompare/components/NumberField.vue'
	const props = defineProps({ form: { type: Object, required: true } })
	const emit = defineEmits(['update:form'])
	function set(key, value) {
		emit('update:form', { ...props.form, [key]: value })
	}
</script>

<style scoped>
	.liquidity-inputs {
		border-top: 1px solid var(--line);
	}
	summary,
	.enable {
		display: flex;
		align-items: center;
		gap: 9px;
		min-height: 44px;
		cursor: pointer;
	}
	summary {
		padding: 6px 18px;
		font-weight: 600;
		font-size: 14px;
	}
	.budget-settings {
		display: grid;
		padding: 0 18px 16px;
		gap: 10px;
	}
	.enable {
		font-size: 14px;
	}
	input {
		accent-color: var(--buy);
	}
</style>
