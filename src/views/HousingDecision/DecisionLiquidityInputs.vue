<template>
	<div class="budget-settings">
		<label class="enable">
			<input
				id="decision-include-budget"
				type="checkbox"
				aria-describedby="decision-budget-scope"
				:checked="form.showLiquidity"
				@change="set('showLiquidity', $event.target.checked)"
			/>
			计入家庭现金和每月结余
		</label>
		<p id="decision-budget-scope" class="parameter-hint">
			{{
				form.showLiquidity
					? '两种方案均计入以下资金，并测算期间是否需要补钱。'
					: '当前只计算住房相关净资产。勾选后可对比包含家庭现金和每月结余的期末净资产。'
			}}
		</p>
		<template v-if="form.showLiquidity">
			<NumberField
				id="decision-startingCashWan"
				label="今天已有的可用资金"
				suffix="万元"
				hint="填卖房前已有的现金和可动用存款，卖房净回款会另行计入转租方案。"
				:model-value="form.startingCashWan"
				@update:model-value="set('startingCashWan', $event)"
			/>
			<NumberField
				id="decision-monthlyBudget"
				label="支付住房费用前的每月结余"
				suffix="元"
				hint="填每月税后收入减去非住房支出后的金额。月供、租金及已列出的费用会另行扣除。"
				signed
				:model-value="form.monthlyBudget"
				@update:model-value="set('monthlyBudget', $event)"
			/>
		</template>
	</div>
</template>

<script setup>
	import NumberField from '../HousingCompare/components/NumberField.vue'
	const props = defineProps({ form: { type: Object, required: true } })
	const emit = defineEmits(['update:form'])
	function set(key, value) {
		emit('update:form', { ...props.form, [key]: value })
	}
</script>

<style scoped>
	.budget-settings {
		display: grid;
		padding: 8px 18px 16px;
		gap: 8px;
		border-top: 1px solid var(--line);
	}
	.enable {
		display: flex;
		align-items: center;
		gap: 9px;
		min-height: 44px;
		font-weight: 600;
		font-size: 14px;
		cursor: pointer;
	}
	input {
		accent-color: var(--buy);
	}
</style>
