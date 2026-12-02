/**
 * 两边从同一笔存款出发，收入相同且足够支付居住开支。
 * 居住开支从“本可以理财的钱”里扣，账户允许为负：负数按同一收益率增长，表示机会成本。
 * 月供里的本金留在房产净值里，利息、税费、装修损耗和卖出成本是消耗。
 * 房价路径不影响现金流，只影响期末房价，所以“跌到多少打平”可以按期末房价反解。
 * 房贷月息 = 年利率 / 12。理财按年化收益率月复利，满 12 个月等于该年化。
 */

const TIE_YUAN = 1
const SENSITIVITY_CHANGES = [-0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.5]

export function leaderOf(advantage) {
	if (advantage > TIE_YUAN) return 'buy'
	if (advantage < -TIE_YUAN) return 'rent'
	return 'tie'
}

export function projectPurchase(input) {
	const priceOk = Number.isFinite(input.purchasePrice) && input.purchasePrice > 0
	const ratioOk =
		Number.isFinite(input.downPaymentRatio) &&
		input.downPaymentRatio >= 0 &&
		input.downPaymentRatio <= 1
	const moneyOk = [input.maintenanceFund, input.otherPurchaseCost, input.renovationCost].every(
		(value) => Number.isFinite(value) && value >= 0
	)
	const rateOk = [input.purchaseTaxRate, input.buyerAgentRate].every(
		(value) => Number.isFinite(value) && value >= 0 && value <= 1
	)
	if (!priceOk || !ratioOk || !moneyOk || !rateOk) return null
	return purchaseBreakdown(input)
}

export function compareHousing(input) {
	const errors = validate(input)
	if (errors.length > 0) return { ok: false, errors }

	const purchase = purchaseBreakdown(input)
	const savings = input.savings ?? purchase.upfront
	if (savings + 1e-6 < purchase.upfront) {
		return { ok: false, errors: ['存款不足以支付首付、税费、装修等前期支出'] }
	}

	const deposit = input.monthlyRent * input.depositMonths
	const loan = purchase.loanAmount
	const loanMonths = loan > 1 ? input.loanYears * 12 : 0
	const monthlyInvestment = (1 + input.investmentAnnualRate) ** (1 / 12) - 1
	const renovationResidual = input.renovationCost * input.renovationRecoveryRate
	const totalMonths = input.years * 12

	let buyerLiquid = savings - purchase.upfront
	let renterLiquid = savings - input.renterUpfrontFee - deposit
	let remaining = loan
	let interestPaid = 0
	let mortgagePaid = 0
	let ownerCostPaid = 0
	let rentPaid = 0
	let moveCostPaid = 0
	let firstPayment = 0
	let lastPayment = 0
	let monthsPaid = 0
	let firstMonthBuyer = 0
	let firstMonthRenter = 0

	const series = []

	for (let month = 1; month <= totalMonths; month += 1) {
		buyerLiquid *= 1 + monthlyInvestment
		renterLiquid *= 1 + monthlyInvestment

		const yearIndex = Math.floor((month - 1) / 12)
		const rentThisMonth = input.monthlyRent * (1 + input.rentGrowthAnnual) ** yearIndex
		const ownerThisMonth =
			input.ownerMonthlyCost * (1 + input.ownerCostGrowthAnnual) ** yearIndex
		const moveCost =
			input.rentMoveYears > 0 && month > 1 && (month - 1) % (input.rentMoveYears * 12) === 0
				? rentThisMonth
				: 0
		const renterCash =
			rentThisMonth + input.renterMonthlyExtra - input.renterMonthlySaving + moveCost

		let mortgagePayment = 0
		if (loan > 1 && month <= loanMonths) {
			const split = mortgageSplit(
				loan,
				input.mortgageAnnualRate,
				loanMonths,
				month,
				input.repaymentType
			)
			mortgagePayment = split.payment
			interestPaid += split.interest
			remaining = split.remaining
			monthsPaid += 1
			if (monthsPaid === 1) firstPayment = split.payment
			lastPayment = split.payment
		}

		const buyerCash = mortgagePayment + ownerThisMonth - input.buyerMonthlySaving
		if (month === 1) {
			firstMonthBuyer = buyerCash
			firstMonthRenter = renterCash
		}

		mortgagePaid += mortgagePayment
		ownerCostPaid += ownerThisMonth
		rentPaid += rentThisMonth
		moveCostPaid += moveCost
		buyerLiquid -= buyerCash
		renterLiquid -= renterCash

		if (month % 12 === 0) {
			const year = month / 12
			const propertyValue = input.purchasePrice * (1 + input.priceGrowthAnnual) ** year
			const position = {
				buyerLiquid,
				renterLiquid,
				deposit,
				remainingLoan: cleanDust(remaining),
				renovationResidual,
				sellingCostRate: input.sellingCostRate,
				exitMode: input.exitMode
			}
			const settled = settle(position, propertyValue)
			series.push({
				year,
				propertyValue,
				remainingLoan: position.remainingLoan,
				buyerLiquid,
				renterLiquid,
				...settled
			})
		}
	}

	const last = series[series.length - 1]
	if (!last) return { ok: false, errors: ['无法完成计算'] }

	const finalPosition = {
		buyerLiquid: last.buyerLiquid,
		renterLiquid: last.renterLiquid,
		deposit,
		remainingLoan: last.remainingLoan,
		renovationResidual,
		sellingCostRate: input.sellingCostRate,
		exitMode: input.exitMode
	}
	const terminal = {
		propertyValue: last.propertyValue,
		grossValue: last.grossValue,
		sellingCost: last.sellingCost,
		buyerLiquid: last.buyerLiquid,
		renterLiquid: last.renterLiquid,
		buyerNetWorth: last.buyerNetWorth,
		renterNetWorth: last.renterNetWorth,
		advantage: last.advantage,
		leader: last.leader
	}
	const cash = {
		ownerCostPaid,
		buyerSaving: input.buyerMonthlySaving * totalMonths,
		rentPaid,
		renterExtraPaid: input.renterMonthlyExtra * totalMonths,
		renterSaving: input.renterMonthlySaving * totalMonths,
		moveCostPaid,
		firstMonthBuyer,
		firstMonthRenter,
		deposit,
		renterUpfrontFee: input.renterUpfrontFee
	}
	const mortgage = {
		firstPayment,
		lastPayment,
		monthsPaid,
		mortgagePaid,
		interestPaid,
		principalPaid: loan - last.remainingLoan,
		remaining: last.remainingLoan
	}
	const data = {
		input,
		purchase,
		savingsUsed: savings,
		renovationResidual,
		mortgage,
		cash,
		terminal,
		breakEven: solveBreakEven(finalPosition, input.purchasePrice, input.years),
		series,
		sensitivity: buildSensitivity(finalPosition, input.purchasePrice, last.propertyValue),
		summary: summarize(series),
		warnings: buildWarnings(input, cash, savings, deposit, terminal.leader, purchase.loanAmount)
	}
	return { ok: true, data }
}

export function netWorthAtPropertyValue(data, propertyValue) {
	const last = data.series[data.series.length - 1]
	if (!last) {
		return { buyerNetWorth: 0, renterNetWorth: 0, advantage: 0, leader: 'tie' }
	}
	const settled = settle(
		{
			buyerLiquid: last.buyerLiquid,
			renterLiquid: last.renterLiquid,
			deposit: data.cash.deposit,
			remainingLoan: last.remainingLoan,
			renovationResidual: data.renovationResidual,
			sellingCostRate: data.input.sellingCostRate,
			exitMode: data.input.exitMode
		},
		propertyValue
	)
	return {
		buyerNetWorth: settled.buyerNetWorth,
		renterNetWorth: settled.renterNetWorth,
		advantage: settled.advantage,
		leader: settled.leader
	}
}

function purchaseBreakdown(input) {
	const downPayment = input.purchasePrice * input.downPaymentRatio
	const loanAmount = input.purchasePrice - downPayment
	const purchaseTax = input.purchasePrice * input.purchaseTaxRate
	const buyerAgent = input.purchasePrice * input.buyerAgentRate
	const upfront =
		downPayment +
		purchaseTax +
		input.maintenanceFund +
		buyerAgent +
		input.otherPurchaseCost +
		input.renovationCost
	return {
		downPayment,
		loanAmount,
		purchaseTax,
		maintenanceFund: input.maintenanceFund,
		buyerAgent,
		otherPurchaseCost: input.otherPurchaseCost,
		renovationCost: input.renovationCost,
		upfront
	}
}

function settle(position, propertyValue) {
	const grossValue = propertyValue + position.renovationResidual
	const keep = saleKeepRatio(position)
	const sellingCost = grossValue * (1 - keep)
	const buyerNetWorth = position.buyerLiquid + grossValue * keep - position.remainingLoan
	const renterNetWorth = position.renterLiquid + position.deposit
	const advantage = buyerNetWorth - renterNetWorth
	return {
		grossValue,
		sellingCost,
		buyerNetWorth,
		renterNetWorth,
		advantage,
		leader: leaderOf(advantage)
	}
}

function saleKeepRatio(position) {
	if (position.exitMode === 'hold') return 1
	return 1 - position.sellingCostRate
}

function solveBreakEven(position, purchasePrice, years) {
	const keep = saleKeepRatio(position)
	if (keep <= 1e-9) return null
	const renterNetWorth = position.renterLiquid + position.deposit
	const propertyValue =
		(renterNetWorth - position.buyerLiquid + position.remainingLoan) / keep -
		position.renovationResidual
	const atZero = settle(position, 0)
	const annualGrowth =
		propertyValue > 0 && purchasePrice > 0
			? (propertyValue / purchasePrice) ** (1 / years) - 1
			: null
	return {
		propertyValue,
		changeRate: purchasePrice > 0 ? propertyValue / purchasePrice - 1 : 0,
		annualGrowth,
		buyerWinsAtZero: atZero.advantage >= -TIE_YUAN
	}
}

function buildSensitivity(position, purchasePrice, assumedPropertyValue) {
	const rows = new Map()
	for (const changeRate of SENSITIVITY_CHANGES) {
		const propertyValue = purchasePrice * (1 + changeRate)
		rows.set(
			Math.round(propertyValue),
			makeSensitivityRow(position, propertyValue, changeRate, 'grid')
		)
	}
	const assumedKey = Math.round(assumedPropertyValue)
	const assumedChange = purchasePrice > 0 ? assumedPropertyValue / purchasePrice - 1 : 0
	const existing = rows.get(assumedKey)
	rows.set(
		assumedKey,
		existing
			? { ...existing, kind: 'assumed' }
			: makeSensitivityRow(position, assumedPropertyValue, assumedChange, 'assumed')
	)
	return [...rows.values()].sort((a, b) => a.propertyValue - b.propertyValue)
}

function makeSensitivityRow(position, propertyValue, changeRate, kind) {
	const settled = settle(position, propertyValue)
	return {
		id: `${kind}-${Math.round(propertyValue)}`,
		kind,
		changeRate,
		propertyValue,
		buyerNetWorth: settled.buyerNetWorth,
		renterNetWorth: settled.renterNetWorth,
		advantage: settled.advantage,
		leader: settled.leader
	}
}

function summarize(series) {
	if (series.length === 0) return '没有可比较的年份。'
	const decisive = series.filter((point) => point.leader !== 'tie')
	if (decisive.length === 0) return `这 ${series.length} 年里，两边净资产几乎一样。`
	const leader = decisive[0]?.leader
	const same = leader !== undefined && decisive.every((point) => point.leader === leader)
	const who = leader === 'buy' ? '买房' : '租房'
	if (same) {
		if (decisive.length === series.length)
			return `这 ${series.length} 年里，${who}的净资产一直更高。`
		return `在能分出高低的年份里，都是${who}更高。`
	}
	const flips = []
	let previous = null
	for (const point of series) {
		if (point.leader === 'tie') continue
		if (previous && point.leader !== previous) {
			const nextWho = point.leader === 'buy' ? '买房' : '租房'
			flips.push(`第 ${point.year} 年起${nextWho}更高`)
		}
		previous = point.leader
	}
	if (flips.length === 0) return '优势在比较期内来回变化。'
	return `优势会换边：${flips.join('，')}。`
}

function buildWarnings(input, cash, savings, deposit, horizonLeader, loanAmount) {
	const warnings = []
	if (input.loanYears === 0 && loanAmount > 1) {
		warnings.push('贷款年限是 0，比较期内不还月供，期末仍扣除全部贷款。')
	}
	if (input.exitMode === 'sell' && input.years < 5) {
		warnings.push(
			input.years < 2
				? '不满 2 年就卖，增值税和个税往往不能免，请把估计税率加进卖出成本。'
				: '不满 5 年，或不是家庭唯一住房时，个税通常不能免。请确认卖出成本已经包含。'
		)
	}
	if (input.exitMode === 'sell' && input.sellingCostRate === 0) {
		warnings.push('卖出成本是 0。实际成交通常还有中介费，多数城市至少留 1% 到 2%。')
	}
	if (cash.firstMonthBuyer > cash.firstMonthRenter + 2000) {
		warnings.push(
			'买房首月现金支出比房租高一截。模型假定收入付得起，多出来的钱按理财收益率计成机会成本。'
		)
	}
	if (deposit + input.renterUpfrontFee > savings + 1) {
		warnings.push(
			'押金和租房一次性费用高于拿来比较的存款，超出部分也按理财收益率计了机会成本。'
		)
	}
	const monthlyLeader = leaderOf(cash.firstMonthRenter - cash.firstMonthBuyer)
	if (monthlyLeader !== 'tie' && horizonLeader !== 'tie' && monthlyLeader !== horizonLeader) {
		warnings.push(
			monthlyLeader === 'buy'
				? '买房首月支出更低，但把首付的理财收益、利息和期末房价算完，租房净资产更高。'
				: '租房首月支出更低，但把整个居住期和期末房价算完，买房净资产更高。'
		)
	}
	return warnings
}

function validate(input) {
	const errors = []
	integerRange(errors, input.years, 1, 40, '居住年数需要是 1 到 40 的整数')
	if (input.exitMode !== 'sell' && input.exitMode !== 'hold') errors.push('期末处理方式不正确')
	range(errors, input.purchasePrice, 1, 100_000_000_000, '房价需要大于 0，且不超过 1000 亿元')
	range(errors, input.downPaymentRatio, 0, 1, '首付比例需要在 0% 到 100% 之间')
	integerRange(errors, input.loanYears, 0, 40, '贷款年限需要是 0 到 40 的整数')
	range(errors, input.mortgageAnnualRate, 0, 0.2, '贷款年利率需要在 0% 到 20% 之间')
	if (input.repaymentType !== 'equal-payment' && input.repaymentType !== 'equal-principal') {
		errors.push('还款方式不正确')
	}
	range(errors, input.purchaseTaxRate, 0, 0.15, '契税等税率需要在 0% 到 15% 之间')
	range(errors, input.maintenanceFund, 0, 100_000_000, '维修基金需要在 0 到 1 亿元之间')
	range(errors, input.buyerAgentRate, 0, 0.05, '买方中介费率需要在 0% 到 5% 之间')
	range(errors, input.otherPurchaseCost, 0, 100_000_000, '其他购房费用需要在 0 到 1 亿元之间')
	range(errors, input.renovationCost, 0, 100_000_000, '装修费需要在 0 到 1 亿元之间')
	range(errors, input.renovationRecoveryRate, 0, 1, '装修残值比例需要在 0% 到 100% 之间')
	range(errors, input.ownerMonthlyCost, 0, 1_000_000, '每月持有成本需要在 0 到 100 万元之间')
	range(errors, input.ownerCostGrowthAnnual, -0.1, 0.2, '持有成本年涨跌需要在 -10% 到 20% 之间')
	range(errors, input.buyerMonthlySaving, 0, 100_000, '买房每月节省需要在 0 到 10 万元之间')
	range(errors, input.monthlyRent, 0, 10_000_000, '月租需要在 0 到 1000 万元之间')
	range(errors, input.rentGrowthAnnual, -0.2, 0.3, '租金年涨跌需要在 -20% 到 30% 之间')
	integerRange(errors, input.depositMonths, 0, 12, '押金月数需要是 0 到 12 的整数')
	range(errors, input.renterUpfrontFee, 0, 10_000_000, '租房一次性费用需要在 0 到 1000 万元之间')
	range(
		errors,
		input.renterMonthlyExtra,
		0,
		1_000_000,
		'租房每月其他成本需要在 0 到 100 万元之间'
	)
	range(errors, input.renterMonthlySaving, 0, 100_000, '租房每月节省需要在 0 到 10 万元之间')
	integerRange(errors, input.rentMoveYears, 0, 20, '换租间隔需要是 0 到 20 的整数')
	if (input.savings !== null) {
		range(errors, input.savings, 0, 100_000_000_000, '存款需要在 0 到 1000 亿元之间')
	}
	range(errors, input.investmentAnnualRate, -0.2, 0.3, '理财年化收益率需要在 -20% 到 30% 之间')
	range(errors, input.priceGrowthAnnual, -0.3, 0.3, '房价年化涨跌需要在 -30% 到 30% 之间')
	range(errors, input.sellingCostRate, 0, 0.3, '卖出成本需要在 0% 到 30% 之间')
	return errors
}

function range(errors, value, min, max, message) {
	if (!Number.isFinite(value) || value < min || value > max) errors.push(message)
}

function integerRange(errors, value, min, max, message) {
	if (!Number.isInteger(value) || value < min || value > max) errors.push(message)
}

function cleanDust(value) {
	if (Math.abs(value) < 1e-6) return 0
	return value
}

export function mortgageSplit(loan, annualRate, loanMonths, monthIndex, type) {
	const i = annualRate / 12
	if (monthIndex < 1 || monthIndex > loanMonths) {
		return {
			payment: 0,
			interest: 0,
			principal: 0,
			remaining: monthIndex >= loanMonths ? 0 : loan
		}
	}
	if (type === 'equal-principal') {
		const principal = loan / loanMonths
		const remainingBefore = (loan * (loanMonths - (monthIndex - 1))) / loanMonths
		const interest = remainingBefore * i
		return {
			payment: principal + interest,
			interest,
			principal,
			remaining: cleanDust((loan * (loanMonths - monthIndex)) / loanMonths)
		}
	}
	const payment = equalPayment(loan, i, loanMonths)
	const remainingBefore = equalRemaining(loan, i, loanMonths, monthIndex - 1)
	const interest = remainingBefore * i
	return {
		payment,
		interest,
		principal: payment - interest,
		remaining: cleanDust(equalRemaining(loan, i, loanMonths, monthIndex))
	}
}

function equalPayment(loan, monthlyRate, months) {
	if (months <= 0 || loan === 0) return 0
	if (monthlyRate === 0) return loan / months
	// expm1 和 log1p 保留低利率时 1 - (1 + i)^(-n) 的有效位。
	const discounted = -Math.expm1(-months * Math.log1p(monthlyRate))
	return loan * (monthlyRate / discounted)
}

function equalRemaining(loan, monthlyRate, months, paidMonths) {
	if (paidMonths <= 0) return loan
	if (paidMonths >= months) return 0
	if (monthlyRate === 0) return (loan * (months - paidMonths)) / months
	const logFactor = Math.log1p(monthlyRate)
	const remainingDiscount = -Math.expm1(-(months - paidMonths) * logFactor)
	const originalDiscount = -Math.expm1(-months * logFactor)
	return loan * (remainingDiscount / originalDiscount)
}
