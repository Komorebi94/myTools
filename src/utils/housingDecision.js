import { mortgageSplit } from './housingCompare'
import { wanToYuan } from './housingFormat'

export function defaultDecisionForm() {
	return {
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
		laterSaleCostPercent: 3,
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
	if (principal > 0) {
		integer(form.loanMonths, 1, 480, '剩余贷款期限须为 1 到 480 个月的整数')
		number(form.mortgagePercent, 0, 20, '贷款年利率须在 0% 到 20% 之间')
		number(form.settlementFee, 0, 100_000_000, '提前结清费用须在 0 到 1 亿元之间')
	} else if (
		![form.loanMonths, form.mortgagePercent, form.settlementFee].every(Number.isFinite)
	) {
		errors.push('贷款期限、利率和提前结清费用须为数字')
	}
	if (form.repaymentType !== 'equal-payment' && form.repaymentType !== 'equal-principal') {
		errors.push('请选择等额本息或等额本金')
	}
	number(form.saleCostPercent, 0, 30, '现在卖出的交易费率须在 0% 到 30% 之间')
	number(form.laterSaleCostPercent, 0, 30, '期末卖出的交易费率须在 0% 到 30% 之间')
	number(form.ownerMonthly, 0, 1_000_000, '每月持有成本须在 0 到 100 万元之间')
	number(form.monthlyRent, 0, 10_000_000, '月租金须在 0 到 1000 万元之间')
	integer(form.depositMonths, 0, 12, '押金须为 0 到 12 个月的整数')
	number(form.moveCost, 0, 10_000_000, '搬家及中介费用须在 0 到 1000 万元之间')
	number(form.rentGrowthPercent, -20, 30, '租金年涨跌须在 -20% 到 30% 之间')
	number(form.investmentPercent, -20, 30, '投资年化收益率须在 -20% 到 30% 之间')
	integer(form.years, 1, 40, '比较年数须为 1 到 40 的整数')
	number(form.futureChangePercent, -100, 100, '期末房价累计涨跌须在 -100% 到 100% 之间')
	return errors
}

export function compareDecision(form) {
	const loan = resolveLoan(form)
	const errors = [...loan.errors, ...validateForm(form, loan.principal)]
	if (errors.length) return { ok: false, errors }

	const currentPrice = wanToYuan(form.currentPriceWan)
	const principal = loan.principal
	const sellNowFee = currentPrice * (form.saleCostPercent / 100)
	const settlementFee = principal > 0 ? form.settlementFee : 0
	const sellNowCash = currentPrice - sellNowFee - principal - settlementFee
	const deposit = form.monthlyRent * form.depositMonths
	const monthlyFactor = (1 + form.investmentPercent / 100) ** (1 / 12)

	// 两边的共同存款和收入抵消；账户为负时按同一收益率计资金占用成本。
	let holdBalance = 0
	let sellBalance = sellNowCash - deposit - form.moveCost
	let remainingLoan = principal
	let nextMortgage = { payment: 0, principal: 0, interest: 0 }
	let monthlyMortgageDecrease = 0
	let mortgagePaid = 0
	let interestPaid = 0
	let rentPaid = 0

	for (let month = 1; month <= form.years * 12; month++) {
		const rent =
			form.monthlyRent * (1 + form.rentGrowthPercent / 100) ** Math.floor((month - 1) / 12)
		let monthlyOutlay = form.ownerMonthly
		if (principal > 0 && month <= form.loanMonths) {
			const split = mortgageSplit(
				principal,
				form.mortgagePercent / 100,
				form.loanMonths,
				month,
				form.repaymentType
			)
			monthlyOutlay += split.payment
			if (month === 1) {
				nextMortgage = {
					payment: split.payment,
					principal: split.principal,
					interest: split.interest
				}
			} else if (month === 2 && form.repaymentType === 'equal-principal') {
				monthlyMortgageDecrease = nextMortgage.payment - split.payment
			}
			mortgagePaid += split.payment
			interestPaid += split.interest
			remainingLoan = split.remaining
		}
		holdBalance = holdBalance * monthlyFactor - monthlyOutlay
		sellBalance = sellBalance * monthlyFactor - rent
		rentPaid += rent
	}

	const laterSaleRate = form.laterSaleCostPercent / 100
	const sellWealth = sellBalance + deposit
	const holdWealthAtZero = holdBalance - remainingLoan
	const futurePrice = currentPrice * (1 + form.futureChangePercent / 100)
	const laterSaleFee = futurePrice * laterSaleRate
	const holdSaleProceeds = futurePrice - laterSaleFee - remainingLoan
	const holdWealth = holdBalance + holdSaleProceeds
	const breakEvenPrice = Math.max(0, (sellWealth - holdWealthAtZero) / (1 - laterSaleRate))
	const ownerCostPaid = form.ownerMonthly * form.years * 12
	const holdOutlay = mortgagePaid + ownerCostPaid
	const rentOutlay = rentPaid + form.moveCost
	const priceScenarios = [-10, -5, 0, 5, 10].map((changePercent) => {
		const price = currentPrice * (1 + changePercent / 100)
		return {
			changePercent,
			price,
			advantage: holdWealthAtZero + price * (1 - laterSaleRate) - sellWealth
		}
	})

	return {
		ok: true,
		data: {
			currentPrice,
			principal,
			history: loan.history,
			sellNowFee,
			settlementFee,
			sellNowCash,
			nextMortgage,
			monthlyMortgageDecrease,
			holdMonthly: nextMortgage.payment + form.ownerMonthly,
			rentMonthly: form.monthlyRent,
			deposit,
			mortgagePaid,
			interestPaid,
			rentPaid,
			remainingLoan,
			futurePrice,
			laterSaleFee,
			holdWealth,
			sellWealth,
			advantage: holdWealth - sellWealth,
			analysis: {
				principalRepaid: principal - remainingLoan,
				ownerCostPaid,
				holdOutlay,
				rentOutlay,
				holdSaleProceeds,
				// 将名义收支与期末净额对账，差额就是资金在持有期间产生的收益或占用成本。
				holdInvestmentEffect: holdBalance + holdOutlay,
				sellInvestmentEffect: sellWealth - sellNowCash + rentOutlay
			},
			priceScenarios,
			breakEvenPrice,
			breakEvenChangePercent: (breakEvenPrice / currentPrice - 1) * 100,
			holdWinsAtZero: holdWealthAtZero - sellWealth > 1e-6,
			historicalPriceChange:
				form.originalPriceWan > 0 ? currentPrice - wanToYuan(form.originalPriceWan) : null
		}
	}
}
