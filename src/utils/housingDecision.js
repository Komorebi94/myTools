import {
	costDefaults,
	saleCosts,
	scheduleDecisionEvents,
	validateDecisionCosts
} from './decisionCosts'
import {
	createDecisionMortgagePlan,
	mortgageOptionDefaults,
	validateMortgageOptions
} from './decisionMortgage'
import { createLiquidityTracker, liquidityDefaults, validateLiquidity } from './decisionLiquidity'
import { wanToYuan } from './housingFormat'

export function defaultDecisionForm() {
	return {
		...costDefaults(),
		...mortgageOptionDefaults(),
		...liquidityDefaults(),
		currentPriceWan: 75,
		loanInputMode: 'balance',
		principalWan: 60,
		originalPriceWan: 0,
		downPaymentWan: 0,
		repaidPrincipalWan: 0,
		paidInterestWan: null,
		loanMonths: 200,
		mortgagePercent: 3.05,
		repaymentType: 'equal-payment',
		saleCostPercent: 3,
		settlementFee: 0,
		ownerMonthly: 249,
		monthlyRent: 2150,
		depositMonths: 1,
		moveCost: 0,
		rentGrowthPercent: 2,
		investmentPercent: 1.5,
		years: 7,
		futureChangePercent: 0
	}
}

export function upgradeDecisionForm(saved) {
	if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null
	const legacyLoan = {
		loanInputMode: 'balance',
		downPaymentWan: 0,
		repaidPrincipalWan: 0,
		paidInterestWan: null
	}
	const predatesHistory = Object.keys(legacyLoan).every((key) => !Object.hasOwn(saved, key))
	const form = {
		...costDefaults(),
		...mortgageOptionDefaults(),
		...liquidityDefaults(),
		...(predatesHistory ? legacyLoan : {}),
		...saved
	}
	return compareDecision(form).ok ? form : null
}

function validWan(value) {
	return Number.isFinite(value) && value >= 0 && value <= 10_000_000
}

function resolveLoan(form) {
	if (form?.loanInputMode !== 'balance' && form?.loanInputMode !== 'history') {
		return { errors: ['请选择贷款余额的填写方式'] }
	}

	const errors = []
	if (form.loanInputMode === 'balance') {
		if (!validWan(form.principalWan)) errors.push('剩余贷款本金须在 0 到 1000 亿元之间')
		if (!validWan(form.originalPriceWan)) errors.push('历史买入价须在 0 到 1000 亿元之间')
		// 切换填法时保留另一组输入。隐藏字段只校验存储类型，切回后再校验金额。
		if (
			!Number.isFinite(form.downPaymentWan) ||
			!Number.isFinite(form.repaidPrincipalWan) ||
			(form.paidInterestWan !== null && !Number.isFinite(form.paidInterestWan))
		) {
			errors.push('历史首付、已还本金和已还利息格式不正确')
		}
		if (errors.length) return { errors }
		return { principal: wanToYuan(form.principalWan), history: null, errors }
	}

	if (!Number.isFinite(form.principalWan)) errors.push('手动填写的贷款余额须为数字')
	if (!validWan(form.originalPriceWan) || wanToYuan(form.originalPriceWan) < 1) {
		errors.push('历史买入总价须大于 0，且不超过 1000 亿元')
	}
	if (!validWan(form.downPaymentWan)) errors.push('首付款须在 0 到 1000 亿元之间')
	if (!validWan(form.repaidPrincipalWan)) errors.push('累计已还本金须在 0 到 1000 亿元之间')
	if (form.paidInterestWan !== null && !validWan(form.paidInterestWan)) {
		errors.push('累计已还利息须在 0 到 1000 亿元之间，不清楚时可留空')
	}
	if (errors.length) return { errors }

	const purchasePrice = wanToYuan(form.originalPriceWan)
	const downPayment = wanToYuan(form.downPaymentWan)
	const originalLoan = purchasePrice - downPayment
	if (originalLoan < 0) return { errors: ['首付款不能超过历史买入总价'] }
	const repaidPrincipal = wanToYuan(form.repaidPrincipalWan)
	if (repaidPrincipal > originalLoan) return { errors: ['累计已还本金不能超过最初贷款本金'] }
	const paidInterest = form.paidInterestWan === null ? null : wanToYuan(form.paidInterestWan)
	if (originalLoan === 0 && paidInterest > 0)
		return { errors: ['买房时没有贷款，累计已还利息应为 0 或留空'] }
	const paidToBank = paidInterest === null ? null : repaidPrincipal + paidInterest
	const paidCash = paidToBank === null ? null : downPayment + paidToBank
	return {
		principal: originalLoan - repaidPrincipal,
		history: {
			purchasePrice,
			downPayment,
			originalLoan,
			repaidPrincipal,
			paidInterest,
			paidToBank,
			paidCash
		},
		errors
	}
}

export function getDecisionPrincipalWan(form) {
	const loan = resolveLoan(form)
	return loan.errors.length ? null : loan.principal / 10000
}

function validateForm(form, principal) {
	if (!form || typeof form !== 'object') return ['请输入房产与居住参数']
	const errors = []

	function number(value, min, max, message) {
		if (!Number.isFinite(value) || value < min || value > max) errors.push(message)
	}

	function integer(value, min, max, message) {
		if (!Number.isInteger(value) || value < min || value > max) errors.push(message)
	}

	number(form.currentPriceWan, 0.0001, 10_000_000, '当前房价须在 1 元到 1000 亿元之间')
	const mainPrincipal = principal - wanToYuan(form.secondPrincipalWan)
	if (mainPrincipal > 0) {
		integer(form.loanMonths, 1, 480, '剩余贷款期限须为 1 到 480 个月的整数')
		number(form.mortgagePercent, 0, 20, '贷款年利率须在 0% 到 20% 之间')
	} else if (![form.loanMonths, form.mortgagePercent].every(Number.isFinite)) {
		errors.push('贷款期限和年利率须为数字')
	}
	if (principal > 0)
		number(form.settlementFee, 0, 100_000_000, '提前结清费用须在 0 到 1 亿元之间')
	else if (!Number.isFinite(form.settlementFee)) errors.push('提前结清费用须为数字')
	if (form.repaymentType !== 'equal-payment' && form.repaymentType !== 'equal-principal') {
		errors.push('请选择等额本息或等额本金')
	}
	number(form.ownerMonthly, 0, 1_000_000, '每月持有成本须在 0 到 100 万元之间')
	number(form.monthlyRent, 0, 10_000_000, '月租金须在 0 到 1000 万元之间')
	integer(form.depositMonths, 0, 12, '押金须为 0 到 12 个月的整数')
	number(form.moveCost, 0, 10_000_000, '搬家及中介费用须在 0 到 1000 万元之间')
	number(form.rentGrowthPercent, -20, 30, '租金年涨跌须在 -20% 到 30% 之间')
	number(form.investmentPercent, -20, 30, '投资年化收益率须在 -20% 到 30% 之间')
	integer(form.years, 1, 40, '比较年数须为 1 到 40 的整数')
	number(form.futureChangePercent, -100, 100, '期末房价累计涨跌须在 -100% 到 100% 之间')
	const mortgageShapeOk = Object.entries(mortgageOptionDefaults()).every(([key, initial]) =>
		typeof initial === 'number' ? Number.isFinite(form[key]) : typeof form[key] === 'string'
	)
	if (!mortgageShapeOk) errors.push('贷款变更或组合贷参数格式不正确')
	if (!errors.length && Number.isFinite(principal))
		errors.push(...validateMortgageOptions(form, principal))
	errors.push(...validateDecisionCosts(form), ...validateLiquidity(form))
	return errors
}

export function compareDecision(form) {
	const loan = resolveLoan(form)
	const errors = [...loan.errors, ...validateForm(form, loan.principal)]
	if (errors.length) return { ok: false, errors }

	const currentPrice = wanToYuan(form.currentPriceWan)
	const principal = loan.principal
	const saleNowCosts = saleCosts(currentPrice, form)
	const sellNowFee = saleNowCosts.total
	const settlementFee = principal > 0 ? form.settlementFee : 0
	const sellNowCash = currentPrice - sellNowFee - principal - settlementFee
	const deposit = form.monthlyRent * form.depositMonths
	const rentStartupCosts = form.moveCost + form.rentBrokerFee
	const monthlyFactor = (1 + form.investmentPercent / 100) ** (1 / 12)
	const months = form.years * 12
	const flows = scheduleDecisionEvents(form.events, months)
	const mortgagePlan = createDecisionMortgagePlan(form, principal)

	// 家庭现金和每月结余在两种方案中相同，单独累计，避免大额共同资产影响方案差额的精度。
	const startingCash = form.showLiquidity ? wanToYuan(form.startingCashWan) : 0
	const monthlyBudget = form.showLiquidity ? form.monthlyBudget : 0
	const commonCashContributions = startingCash + monthlyBudget * months
	let commonCash = startingCash
	let holdExtraNet = flows.hold[0]
	let sellExtraNet = flows.sell[0]
	let holdBalance = -holdExtraNet
	let sellBalance = sellNowCash - deposit - rentStartupCosts - sellExtraNet
	const liquidity = createLiquidityTracker(form, {
		holdInitial: holdBalance,
		sellInitial: sellBalance
	})
	let mortgagePaid = 0
	let interestPaid = 0
	let rentPaid = 0
	let ownerCostPaid = 0
	let prepaymentFees = 0
	for (let month = 1; month <= months; month++) {
		const yearIndex = Math.floor((month - 1) / 12)
		const rent = form.monthlyRent * (1 + form.rentGrowthPercent / 100) ** yearIndex
		const ownerCost = form.ownerMonthly * (1 + form.ownerGrowthPercent / 100) ** yearIndex
		const mortgage = mortgagePlan[month - 1]
		const holdExpense =
			ownerCost + (mortgage?.payment ?? 0) + (mortgage?.fee ?? 0) + flows.hold[month]
		const sellExpense = rent + flows.sell[month]
		mortgagePaid += mortgage?.payment ?? 0
		interestPaid += mortgage?.interest ?? 0
		prepaymentFees += mortgage?.fee ?? 0
		ownerCostPaid += ownerCost
		rentPaid += rent
		holdExtraNet += flows.hold[month]
		sellExtraNet += flows.sell[month]
		holdBalance = holdBalance * monthlyFactor - holdExpense
		sellBalance = sellBalance * monthlyFactor - sellExpense
		commonCash = commonCash * monthlyFactor + monthlyBudget
		liquidity?.advance(month, holdExpense, sellExpense)
	}

	const remainingLoan = mortgagePlan[months - 1]?.remaining ?? 0
	const futurePrice = currentPrice * (1 + form.futureChangePercent / 100)
	const holdEquity = futurePrice - remainingLoan
	const holdCash = commonCash + holdBalance
	const sellCash = commonCash + sellBalance
	const holdWealth = holdCash + holdEquity
	const sellWealth = sellCash + deposit
	const equalWealthPrice = remainingLoan + (sellBalance + deposit - holdBalance)
	const breakEvenPrice = Math.max(0, equalWealthPrice)
	const holdOutlay = mortgagePaid + prepaymentFees + ownerCostPaid + holdExtraNet
	const rentOutlay = rentPaid + rentStartupCosts + sellExtraNet
	const holdInvestmentEffect = holdBalance + holdOutlay
	const sellInvestmentEffect = sellBalance + deposit - sellNowCash + rentOutlay
	const commonInvestmentEffect = commonCash - commonCashContributions
	const gainFactors = [
		{ label: '房价涨跌', amount: futurePrice - currentPrice },
		{
			label: '持有省下的卖房及结清费用',
			amount: sellNowFee + settlementFee
		},
		{ label: '省下的租金及租住一次性费用', amount: rentPaid + rentStartupCosts },
		{
			label: '房贷利息、提前还本手续费及持有费用',
			amount: -(interestPaid + prepaymentFees + ownerCostPaid)
		}
	]
	if (holdExtraNet !== 0 || sellExtraNet !== 0) {
		gainFactors.push({ label: '额外收支差', amount: sellExtraNet - holdExtraNet })
	}
	gainFactors.push({
		label: '资金收益及占用成本差',
		amount: holdInvestmentEffect - sellInvestmentEffect
	})
	const priceScenarios = [-10, -5, 0, 5, 10].map((changePercent) => {
		const price = currentPrice * (1 + changePercent / 100)
		return {
			changePercent,
			price,
			advantage: price - equalWealthPrice
		}
	})

	const first = mortgagePlan[0]
	const nextMortgage = {
		payment: first?.regularPayment ?? 0,
		principal: first ? first.principal - first.extraPrincipal : 0,
		interest: first?.interest ?? 0
	}
	const steadyPrincipal =
		form.repaymentType === 'equal-principal' &&
		!form.secondPrincipalWan &&
		!form.rateChangeMonth &&
		!form.prepayMonth
	const monthlyMortgageDecrease =
		steadyPrincipal && mortgagePlan.length > 1
			? first.regularPayment - mortgagePlan[1].regularPayment
			: 0

	return {
		ok: true,
		data: {
			currentPrice,
			principal,
			history: loan.history,
			saleNowCosts,
			sellNowFee,
			settlementFee,
			sellNowCash,
			mortgagePlan,
			nextMortgage,
			monthlyMortgageDecrease,
			nextExtraPrincipal: first?.extraPrincipal ?? 0,
			nextPrepaymentFee: first?.fee ?? 0,
			holdMonthly: (first?.payment ?? 0) + (first?.fee ?? 0) + form.ownerMonthly,
			rentMonthly: form.monthlyRent,
			deposit,
			mortgagePaid,
			interestPaid,
			rentPaid,
			remainingLoan,
			futurePrice,
			holdEquity,
			holdCash,
			sellCash,
			commonCashContributions,
			holdWealth,
			sellWealth,
			advantage: futurePrice - equalWealthPrice,
			analysis: {
				principalRepaid: principal - remainingLoan,
				ownerCostPaid,
				prepaymentFees,
				holdExtraNet,
				sellExtraNet,
				holdOutlay,
				rentOutlay,
				holdInvestmentEffect: holdInvestmentEffect + commonInvestmentEffect,
				sellInvestmentEffect: sellInvestmentEffect + commonInvestmentEffect,
				gainFactors
			},
			liquidity: liquidity?.result() ?? null,
			priceScenarios,
			breakEvenPrice,
			breakEvenChangePercent: (breakEvenPrice / currentPrice - 1) * 100,
			holdWinsAtZero: equalWealthPrice < -1e-6,
			historicalPriceChange:
				form.originalPriceWan > 0 ? currentPrice - wanToYuan(form.originalPriceWan) : null
		}
	}
}
