import { wanToYuan } from './housingFormat'

export function liquidityDefaults() {
	return { showLiquidity: false, startingCashWan: 0, monthlyBudget: 0 }
}

export function validateLiquidity(form) {
	const errors = []
	if (typeof form.showLiquidity !== 'boolean') errors.push('请选择是否测算现金周转')
	if (
		!Number.isFinite(form.startingCashWan) ||
		(form.showLiquidity && (form.startingCashWan < 0 || form.startingCashWan > 10_000_000))
	) {
		errors.push('可动用现金须在 0 到 1000 亿元之间')
	}
	if (
		!Number.isFinite(form.monthlyBudget) ||
		(form.showLiquidity && Math.abs(form.monthlyBudget) > 100_000_000)
	) {
		errors.push('每月可用结余须在正负 1 亿元之间')
	}
	return errors
}

// 月度预算为扣完非住房生活支出后的净现金流。这里按可动用现金检查缺口，收益在方案价值比较中单算。
function cashAccount(initial) {
	let balance = initial
	let lowest = initial
	let firstShortMonth = initial < -0.005 ? 0 : null
	return {
		advance(month, netInflow) {
			balance += netInflow
			lowest = Math.min(lowest, balance)
			if (firstShortMonth === null && balance < -0.005) firstShortMonth = month
		},
		result() {
			return { lowest, firstShortMonth }
		}
	}
}

export function createLiquidityTracker(form, { holdInitial, sellInitial }) {
	if (!form.showLiquidity) return null
	const startingCash = wanToYuan(form.startingCashWan)
	const hold = cashAccount(startingCash + holdInitial)
	const sell = cashAccount(startingCash + sellInitial)
	return {
		advance(month, holdNetExpense, sellNetExpense) {
			hold.advance(month, form.monthlyBudget - holdNetExpense)
			sell.advance(month, form.monthlyBudget - sellNetExpense)
		},
		result() {
			return { hold: hold.result(), sell: sell.result() }
		}
	}
}
