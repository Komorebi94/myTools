<template>
	<section class="comparison-overview" aria-label="测算结果">
		<div class="overview-banner">
			<img class="overview-art" src="../residences.webp" alt="" width="720" height="480" />
			<div class="overview-copy" aria-live="polite" aria-atomic="true">
				<p class="overview-context">
					<HousingIcon name="calendar" :size="15" />
					{{ data.input.years }} 年后 ·
					{{ data.input.exitMode === 'sell' ? '卖出变现' : '继续持有' }}
				</p>
				<h2>{{ verdictTitle(data.terminal.leader) }}</h2>
				<p v-if="data.terminal.leader === 'tie'" class="overview-gap">
					两种方案的期末净资产差额在 1 元以内
				</p>
				<p v-else class="overview-gap">
					预计净资产多出
					<strong>{{ formatMoney(Math.abs(data.terminal.advantage)) }}</strong>
				</p>
			</div>
		</div>
		<dl class="overview-balances">
			<div class="balance-card balance-buy">
				<dt>
					<span class="balance-icon"><HousingIcon name="home" :size="17" /></span
					>买房期末净资产
				</dt>
				<dd>{{ formatMoney(data.terminal.buyerNetWorth) }}</dd>
			</div>
			<div class="balance-card balance-rent">
				<dt>
					<span class="balance-icon"><HousingIcon name="key" :size="17" /></span
					>租房期末净资产
				</dt>
				<dd>{{ formatMoney(data.terminal.renterNetWorth) }}</dd>
			</div>
		</dl>
		<p
			v-if="data.terminal.buyerNetWorth < 0 || data.terminal.renterNetWorth < 0"
			class="balance-note"
		>
			测算未计工资收入。净资产为负，表示居住支出及其机会成本已超过该方案的资产。
		</p>
	</section>
</template>

<script setup>
	import { formatMoney } from '@/utils/housingFormat'
	import { verdictTitle } from '@/utils/housingNarration'
	import HousingIcon from './HousingIcon.vue'

	defineProps({ data: { type: Object, required: true } })
</script>

<style scoped>
	.comparison-overview {
		display: grid;
		gap: 12px;
		min-width: 0;
	}
	.overview-banner {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		display: flex;
		align-items: center;
		min-height: 178px;
		border-radius: var(--radius);
		color: #f6faef;
		background: #154134;
	}
	.overview-art {
		position: absolute;
		z-index: -1;
		right: 2%;
		top: 0;
		width: 45%;
		height: 100%;
		object-fit: contain;
		object-position: center;
		mix-blend-mode: lighten;
		opacity: 0.92;
		pointer-events: none;
	}
	.overview-copy {
		padding: 26px 30px;
		width: 58%;
	}
	.overview-context {
		display: flex;
		align-items: center;
		gap: 7px;
		color: #d4e4ce;
		font-size: 13px;
		font-weight: 550;
	}
	.overview-copy h2 {
		margin: 8px 0 10px;
		font-size: clamp(29px, 3.3vw, 44px);
		font-weight: 650;
		letter-spacing: -0.04em;
		line-height: 1.2;
	}
	.overview-gap {
		overflow-wrap: anywhere;
		color: #e3eae1;
		font-size: 14px;
		line-height: 1.65;
	}
	.overview-gap strong {
		color: #e6f3b3;
		font-size: 1.2em;
		font-weight: 650;
		font-variant-numeric: tabular-nums;
	}
	.overview-balances {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	.balance-note {
		color: var(--muted);
		line-height: 1.6;
		font-size: 12px;
	}
	.balance-card {
		padding: 15px 21px 17px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--card);
		min-width: 0;
	}
	.balance-card dt {
		display: flex;
		align-items: center;
		gap: 9px;
		color: var(--muted);
		font-size: 14px;
		font-weight: 550;
	}
	.balance-icon {
		display: inline-grid;
		place-items: center;
		flex-shrink: 0;
		width: 29px;
		height: 29px;
		border-radius: 8px;
		background: #e6efe6;
		color: var(--buy);
	}
	.balance-rent .balance-icon {
		color: var(--rent);
		background: #f7e9de;
	}
	.balance-card dd {
		margin-top: 6px;
		color: var(--ink);
		font-size: clamp(21px, 2.25vw, 32px);
		font-weight: 600;
		letter-spacing: -0.03em;
		line-height: 1.25;
		overflow-wrap: anywhere;
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 600px) {
		.comparison-overview,
		.overview-balances {
			gap: 9px;
		}
		.overview-banner {
			min-height: 155px;
		}
		.overview-copy {
			padding: 20px 0 21px 18px;
			width: 65%;
		}
		.overview-copy h2 {
			font-size: 29px;
		}
		.overview-art {
			right: -1%;
			width: 45%;
			opacity: 0.74;
			mask-image: linear-gradient(to right, transparent, black 18%);
		}
		.overview-context,
		.overview-gap {
			font-size: 12px;
		}
		.balance-card {
			padding: 12px 13px 14px;
		}
		.balance-card dt {
			gap: 6px;
			font-size: 12px;
		}
		.balance-icon {
			width: 23px;
			height: 23px;
			border-radius: 6px;
		}
		.balance-icon svg {
			width: 14px;
			height: 14px;
		}
	}
</style>
