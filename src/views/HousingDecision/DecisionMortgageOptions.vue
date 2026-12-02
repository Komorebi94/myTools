<template>
	<details v-if="principalWan > 0" class="mortgage-options">
		<summary>
			<HousingIcon name="layers" :size="17" />组合贷、调息和提前还款
			<HousingIcon class="chevron" name="chevron-down" :size="16" />
		</summary>
		<div class="options-body">
			<p class="active-summary">
				第二笔贷款{{
					form.secondPrincipalWan > 0 ? form.secondPrincipalWan + ' 万元' : '未启用'
				}}
				· {{ form.rateChangeMonth ? '第 ' + form.rateChangeMonth + ' 期调息' : '无调息' }} ·
				{{ form.prepayMonth ? '第 ' + form.prepayMonth + ' 期提前还本' : '无提前还本' }}
			</p>
			<fieldset>
				<legend>第二笔贷款</legend>
				<NumberField
					id="decision-secondPrincipalWan"
					label="第二笔贷款剩余本金"
					suffix="万元"
					:model-value="form.secondPrincipalWan"
					:hint="'两笔合计 ' + principalWan + ' 万元。填 0 表示单笔贷款。'"
					@update:model-value="set('secondPrincipalWan', $event)"
				/>
				<template v-if="form.secondPrincipalWan > 0">
					<p v-if="form.secondPrincipalWan <= principalWan" class="principal-note">
						主贷余额 {{ mainPrincipalWan }} 万元
					</p>
					<NumberField
						id="decision-secondLoanMonths"
						label="第二笔剩余期数"
						suffix="个月"
						:model-value="form.secondLoanMonths"
						@update:model-value="set('secondLoanMonths', $event)"
					/>
					<NumberField
						id="decision-secondMortgagePercent"
						label="第二笔年利率"
						suffix="%"
						:model-value="form.secondMortgagePercent"
						@update:model-value="set('secondMortgagePercent', $event)"
					/>
					<label for="decision-secondRepaymentType" class="choice"
						>第二笔还款方式
						<select
							id="decision-secondRepaymentType"
							:value="form.secondRepaymentType"
							@change="set('secondRepaymentType', $event.target.value)"
						>
							<option value="equal-payment">等额本息</option>
							<option value="equal-principal">等额本金</option>
						</select>
					</label>
				</template>
			</fieldset>
			<fieldset>
				<legend>主贷利率调整</legend>
				<NumberField
					id="decision-rateChangeMonth"
					label="调息生效期数"
					suffix="期"
					:model-value="form.rateChangeMonth"
					hint="从下期月供开始计数。填 1 表示下期按新利率计息，填 0 表示全程沿用当前利率。"
					@update:model-value="set('rateChangeMonth', $event)"
				/>
				<NumberField
					v-if="form.rateChangeMonth > 0"
					id="decision-newMortgagePercent"
					label="调息后年利率"
					suffix="%"
					:model-value="form.newMortgagePercent"
					@update:model-value="set('newMortgagePercent', $event)"
				/>
			</fieldset>
			<fieldset>
				<legend>主贷提前还本</legend>
				<NumberField
					id="decision-prepayMonth"
					label="提前还本期数"
					suffix="期"
					:model-value="form.prepayMonth"
					hint="填 0 表示不提前还。先付该期正常月供，再追加还本。从下期起按原到期日重算月供。"
					@update:model-value="set('prepayMonth', $event)"
				/>
				<template v-if="form.prepayMonth > 0">
					<NumberField
						id="decision-prepayWan"
						label="额外偿还本金"
						suffix="万元"
						:model-value="form.prepayWan"
						@update:model-value="set('prepayWan', $event)"
					/>
					<NumberField
						id="decision-prepayFee"
						label="当期提前还本手续费"
						suffix="元"
						:model-value="form.prepayFee"
						@update:model-value="set('prepayFee', $event)"
					/>
				</template>
			</fieldset>
		</div>
	</details>
</template>

<script setup>
	import { computed } from 'vue'
	import NumberField from '@/views/HousingCompare/components/NumberField.vue'
	import HousingIcon from '@/views/HousingCompare/components/HousingIcon.vue'

	const props = defineProps({
		form: { type: Object, required: true },
		principalWan: { type: Number, default: null }
	})
	const emit = defineEmits(['update:form'])
	const mainPrincipalWan = computed(() =>
		(props.principalWan - props.form.secondPrincipalWan).toLocaleString('zh-CN', {
			maximumFractionDigits: 4
		})
	)
	function set(key, value) {
		emit('update:form', { ...props.form, [key]: value })
	}
</script>

<style scoped>
	.mortgage-options {
		min-width: 0;
		border-top: 1px solid var(--line, #dce2d7);
	}
	summary {
		display: flex;
		align-items: center;
		gap: 7px;
		padding: 13px 18px;
		min-height: 44px;
		color: var(--ink, #21372d);
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary > svg {
		color: var(--buy, #29664f);
	}
	.chevron {
		margin-left: auto;
	}
	details[open] .chevron {
		transform: rotate(180deg);
	}
	.options-body {
		display: grid;
		gap: 14px;
		padding: 0 18px 16px;
	}
	fieldset {
		display: grid;
		gap: 9px;
		min-width: 0;
		margin: 0;
		border: 0;
		border-top: 1px solid var(--line, #dce2d7);
		padding: 8px 0 0;
	}
	legend {
		padding-right: 7px;
		font-size: 14px;
		font-weight: 650;
	}
	.active-summary,
	.principal-note {
		margin: 0;
		color: var(--muted, #596b60);
		font-size: 12px;
		line-height: 1.6;
	}
	.choice {
		font-size: 13px;
		font-weight: 550;
	}
	select {
		width: 100%;
		min-height: 44px;
		margin-top: 6px;
		border: 1px solid var(--line, #dce2d7);
		border-radius: 8px;
		padding-inline: 9px;
		background: #fbfcfa;
		color: inherit;
		font: inherit;
		font-size: 16px;
	}
</style>
