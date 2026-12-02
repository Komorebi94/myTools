import { wanToYuan } from './housingFormat'

export const STORAGE_KEY = 'housing-compare-form-v1'

const NUMBER_KEYS = [
	'years',
	'purchasePriceWan',
	'downPaymentPercent',
	'loanYears',
	'mortgagePercent',
	'purchaseTaxPercent',
	'maintenanceFundWan',
	'buyerAgentPercent',
	'otherPurchaseWan',
	'renovationWan',
	'renovationRecoveryPercent',
	'ownerMonthly',
	'ownerCostGrowthPercent',
	'buyerMonthlySaving',
	'monthlyRent',
	'rentGrowthPercent',
	'depositMonths',
	'renterUpfront',
	'renterMonthlyExtra',
	'renterMonthlySaving',
	'rentMoveYears',
	'savingsWan',
	'investmentPercent',
	'priceGrowthPercent',
	'sellingCostPercent'
]

export function defaultForm() {
	return {
		years: 7,
		exitMode: 'sell',
		purchasePriceWan: 55,
		downPaymentPercent: 100,
		loanYears: 30,
		mortgagePercent: 2.6,
		repaymentType: 'equal-payment',
		purchaseTaxPercent: 1,
		maintenanceFundWan: 1.5,
		buyerAgentPercent: 1,
		otherPurchaseWan: 0,
		renovationWan: 15,
		renovationRecoveryPercent: 0,
		ownerMonthly: 400,
		ownerCostGrowthPercent: 0,
		buyerMonthlySaving: 0,
		monthlyRent: 1600,
		rentGrowthPercent: 2,
		depositMonths: 1,
		renterUpfront: 0,
		renterMonthlyExtra: 0,
		renterMonthlySaving: 0,
		rentMoveYears: 0,
		savingsMode: 'auto',
		savingsWan: 0,
		investmentPercent: 1.5,
		priceGrowthPercent: 0,
		sellingCostPercent: 3
	}
}

export function toCompareInput(form) {
	const rate = (percent) => percent / 100
	return {
		years: Math.round(form.years),
		exitMode: form.exitMode,
		purchasePrice: wanToYuan(form.purchasePriceWan),
		downPaymentRatio: rate(form.downPaymentPercent),
		loanYears: Math.round(form.loanYears),
		mortgageAnnualRate: rate(form.mortgagePercent),
		repaymentType: form.repaymentType,
		purchaseTaxRate: rate(form.purchaseTaxPercent),
		maintenanceFund: wanToYuan(form.maintenanceFundWan),
		buyerAgentRate: rate(form.buyerAgentPercent),
		otherPurchaseCost: wanToYuan(form.otherPurchaseWan),
		renovationCost: wanToYuan(form.renovationWan),
		renovationRecoveryRate: rate(form.renovationRecoveryPercent),
		ownerMonthlyCost: form.ownerMonthly,
		ownerCostGrowthAnnual: rate(form.ownerCostGrowthPercent),
		buyerMonthlySaving: form.buyerMonthlySaving,
		monthlyRent: form.monthlyRent,
		rentGrowthAnnual: rate(form.rentGrowthPercent),
		depositMonths: Math.round(form.depositMonths),
		renterUpfrontFee: form.renterUpfront,
		renterMonthlyExtra: form.renterMonthlyExtra,
		renterMonthlySaving: form.renterMonthlySaving,
		rentMoveYears: Math.round(form.rentMoveYears),
		savings: form.savingsMode === 'auto' ? null : wanToYuan(form.savingsWan),
		investmentAnnualRate: rate(form.investmentPercent),
		priceGrowthAnnual: rate(form.priceGrowthPercent),
		sellingCostRate: rate(form.sellingCostPercent)
	}
}

export function parseStoredForm(value) {
	if (typeof value !== 'object' || value === null) return null
	const next = defaultForm()
	for (const key of NUMBER_KEYS) {
		const item = value[key]
		if (typeof item !== 'number' || !Number.isFinite(item)) return null
		next[key] = item
	}
	if (value.exitMode !== 'sell' && value.exitMode !== 'hold') return null
	if (value.repaymentType !== 'equal-payment' && value.repaymentType !== 'equal-principal') {
		return null
	}
	if (value.savingsMode !== 'auto' && value.savingsMode !== 'custom') return null
	next.exitMode = value.exitMode
	next.repaymentType = value.repaymentType
	next.savingsMode = value.savingsMode
	return next
}

export function loadForm() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return defaultForm()
		return parseStoredForm(JSON.parse(raw)) ?? defaultForm()
	} catch {
		return defaultForm()
	}
}

export function saveForm(form) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(form))
	} catch {
		// 浏览器拒绝存储时，比较器仍然可用。
	}
}
