import { describe, expect, it } from 'vitest'
import {
	compareDecision,
	defaultDecisionForm,
	getDecisionPrincipalWan,
	upgradeDecisionForm
} from '../src/utils/housingDecision.js'

import { costDefaults } from '../src/utils/decisionCosts.js'
import { mortgageOptionDefaults } from '../src/utils/decisionMortgage.js'
import { liquidityDefaults } from '../src/utils/decisionLiquidity.js'

function scenario(overrides = {}) {
	return {
		...costDefaults(),
		...mortgageOptionDefaults(),
		...liquidityDefaults(),
		currentPriceWan: 100,
		loanInputMode: 'balance',
		principalWan: 0,
		originalPriceWan: 0,
		downPaymentWan: 0,
		repaidPrincipalWan: 0,
		paidInterestWan: null,
		loanMonths: 240,
		mortgagePercent: 0,
		repaymentType: 'equal-payment',
		saleCostPercent: 0,
		settlementFee: 0,
		ownerMonthly: 0,
		monthlyRent: 0,
		depositMonths: 0,
		moveCost: 0,
		investmentPercent: 0,
		rentGrowthPercent: 0,
		years: 1,
		futureChangePercent: 0,
		...overrides
	}
}

function calculate(form) {
	const result = compareDecision(form)
	if (!result.ok) throw new Error(result.errors.join('\n'))
	return result.data
}

describe('卖房或持有', () => {
	it('按市值 75 万、银行余额 60 万的示例测算七年', () => {
		const form = defaultDecisionForm()
		expect(form).toMatchObject({
			loanInputMode: 'balance',
			currentPriceWan: 75,
			principalWan: 60,
			loanMonths: 200,
			mortgagePercent: 2.6,
			repaymentType: 'equal-payment',
			ownerMonthly: 249,
			monthlyRent: 2150,
			rentGrowthPercent: 1,
			years: 7,
			settlementFee: 0,
			saleCostPercent: 3
		})
		const result = calculate(form)
		expect(result.sellNowCash).toBe(127_500)
		expect(result.nextMortgage.payment).toBeCloseTo(3700, 2)
		expect(result.nextMortgage.principal).toBeCloseTo(2400, 2)
		expect(result.nextMortgage.interest).toBeCloseTo(1300, 2)
		expect(result.holdMonthly).toBeCloseTo(3949, 2)
		expect(result.rentMonthly).toBe(2150)
		expect(result.deposit).toBe(2150)
		expect(result.remainingLoan).toBeCloseTo(379_150.79, 2)
		expect(result.rentPaid).toBeCloseTo(186_109.21, 2)
		expect(result.holdCash).toBeCloseTo(-349_401.12, 2)
		expect(result.holdEquity).toBeCloseTo(370_849.21, 2)
		expect(result.sellCash).toBeCloseTo(-56_796.42, 2)
		expect(result.sellWealth).toBeCloseTo(-54_646.42, 2)
		expect(result.breakEvenPrice).toBeCloseTo(673_905.48, 2)
		expect(result.advantage).toBeCloseTo(76_094.52, 2)
		expect(result.historicalPriceChange).toBeNull()
	})

	it('排除历史买入价等沉没成本', () => {
		const base = calculate(scenario())
		const historical = calculate(scenario({ originalPriceWan: 150 }))
		expect(base.sellWealth).toBe(1_000_000)
		expect(base.holdWealth).toBe(1_000_000)
		expect(base.advantage).toBe(0)
		expect(historical.historicalPriceChange).toBe(-500_000)
		expect(historical.advantage).toBe(base.advantage)
		expect(historical.breakEvenPrice).toBe(base.breakEvenPrice)
	})

	it('现在卖房扣费还贷，持有方案按期末市值扣除贷款余额', () => {
		const result = calculate(
			scenario({
				principalWan: 20,
				loanMonths: 24,
				saleCostPercent: 3,
				settlementFee: 1500,
				moveCost: 2000,
				futureChangePercent: -10
			})
		)
		expect(result.sellNowFee).toBe(30_000)
		expect(result.sellNowCash).toBe(768_500)
		expect(result.sellWealth).toBe(766_500)
		expect(result.remainingLoan).toBeCloseTo(100_000, 6)
		expect(result.holdEquity).toBeCloseTo(800_000, 6)
		expect(result.holdWealth).toBeCloseTo(700_000, 6)
		expect(result.advantage).toBeCloseTo(-66_500, 6)
	})

	it('等额本金的还款到期停止，期末只扣未还本金', () => {
		const result = calculate(
			scenario({
				principalWan: 12,
				loanMonths: 12,
				mortgagePercent: 12,
				repaymentType: 'equal-principal',
				ownerMonthly: 100,
				years: 2
			})
		)
		expect(result.holdMonthly).toBe(11_300)
		expect(result.nextMortgage).toEqual({ payment: 11_200, principal: 10_000, interest: 1200 })
		expect(result.monthlyMortgageDecrease).toBeCloseTo(100, 8)
		expect(result.interestPaid).toBeCloseTo(7800, 6)
		expect(result.mortgagePaid).toBeCloseTo(127_800, 6)
		expect(result.remainingLoan).toBe(0)
		expect(result.analysis.principalRepaid).toBeCloseTo(120_000, 6)
		expect(result.holdEquity).toBe(1_000_000)
		expect(result.analysis.holdOutlay).toBeCloseTo(127_800 + 24 * 100, 6)
		expect(result.advantage).toBeCloseTo(-7800 - 24 * 100, 6)
	})

	it('等额本息的本金从贷款余额转为房屋净值', () => {
		const result = calculate(
			scenario({
				principalWan: 12,
				loanMonths: 24,
				mortgagePercent: 12,
				repaymentType: 'equal-payment'
			})
		)
		const payment = (120_000 * 0.01) / (1 - 1.01 ** -24)
		expect(result.holdMonthly).toBeCloseTo(payment, 6)
		expect(result.nextMortgage.payment).toBeCloseTo(payment, 6)
		expect(result.nextMortgage.interest).toBeCloseTo(1200, 6)
		expect(result.nextMortgage.principal).toBeCloseTo(payment - 1200, 6)
		expect(result.monthlyMortgageDecrease).toBe(0)
		expect(result.remainingLoan).toBeCloseTo(
			120_000 * 1.01 ** 12 - payment * ((1.01 ** 12 - 1) / 0.01),
			6
		)
		expect(result.advantage).toBeCloseTo(-result.interestPaid, 6)
	})

	it('允许卖房还贷后需要贴钱，并计入该差额的资金占用', () => {
		const result = calculate(
			scenario({
				currentPriceWan: 10,
				principalWan: 15,
				loanMonths: 24,
				saleCostPercent: 3,
				settlementFee: 1000,
				investmentPercent: 10
			})
		)
		expect(result.sellNowCash).toBe(-54_000)
		expect(result.sellWealth).toBeCloseTo(-59_400, 6)
	})

	it('无贷款时不产生月供或提前结清费用', () => {
		const result = calculate(scenario({ principalWan: 0, loanMonths: 0, settlementFee: 900 }))
		expect(result.settlementFee).toBe(0)
		expect(result.sellNowCash).toBe(1_000_000)
		expect(result.mortgagePaid).toBe(0)
		expect(result.nextMortgage).toEqual({ payment: 0, principal: 0, interest: 0 })
		expect(result.monthlyMortgageDecrease).toBe(0)
	})

	it.each(['equal-payment', 'equal-principal'])('最后一期 %s 的本金全部结清', (repaymentType) => {
		const result = calculate(
			scenario({ principalWan: 12, loanMonths: 1, mortgagePercent: 12, repaymentType })
		)
		expect(result.nextMortgage.principal).toBeCloseTo(120_000, 6)
		expect(result.nextMortgage.interest).toBeCloseTo(1200, 6)
		expect(result.nextMortgage.payment).toBeCloseTo(121_200, 6)
		expect(result.remainingLoan).toBe(0)
		expect(result.monthlyMortgageDecrease).toBe(0)
	})

	it.each(['equal-payment', 'equal-principal'])('零利率 %s 的月供只有本金', (repaymentType) => {
		const result = calculate(
			scenario({ principalWan: 12, loanMonths: 24, mortgagePercent: 0, repaymentType })
		)
		expect(result.nextMortgage).toEqual({ payment: 5000, interest: 0, principal: 5000 })
		expect(result.monthlyMortgageDecrease).toBe(0)
	})

	it('清空贷款余额后忽略隐藏的贷款参数，再次使用贷款时校验', () => {
		const form = scenario({ loanMonths: -1, mortgagePercent: 21, settlementFee: -10 })
		expect(calculate(form)).toEqual(calculate(scenario()))
		const result = compareDecision({ ...form, principalWan: 10 })
		expect(result.ok).toBe(false)
		expect(result.errors).toHaveLength(3)
	})

	it('按月复利、月末扣支出，押金本金计入资产但不计可用现金', () => {
		const result = calculate(
			scenario({
				currentPriceWan: 10,
				investmentPercent: 10,
				ownerMonthly: 100,
				monthlyRent: 1000,
				depositMonths: 2,
				moveCost: 300
			})
		)
		const monthlyGrowth = 1.1 ** (1 / 12) - 1
		const monthlySeriesFactor = 0.1 / monthlyGrowth
		expect(result.sellWealth).toBeCloseTo(
			(100_000 - 2000 - 300) * 1.1 - 1000 * monthlySeriesFactor + 2000,
			6
		)
		expect(result.holdWealth).toBeCloseTo(100_000 - 100 * monthlySeriesFactor, 6)
		expect(result.sellWealth - result.sellCash).toBeCloseTo(2000, 6)
	})

	it('租金按年增长，房价涨跌按整个比较期累计', () => {
		const result = calculate(
			scenario({
				years: 3,
				monthlyRent: 1000,
				rentGrowthPercent: 10,
				futureChangePercent: -10
			})
		)
		expect(result.rentPaid).toBeCloseTo(12 * (1000 + 1100 + 1210), 6)
		expect(result.futurePrice).toBe(900_000)
	})

	it('反解的房价能使两边期末净资产打平', () => {
		const form = scenario({
			principalWan: 50,
			loanMonths: 240,
			mortgagePercent: 3,
			investmentPercent: 2,
			years: 3,
			saleCostPercent: 2,
			monthlyRent: 2700
		})
		const comparison = calculate(form)
		expect(comparison.breakEvenPrice).toBeGreaterThan(0)
		expect(
			calculate({ ...form, futureChangePercent: comparison.breakEvenChangePercent }).advantage
		).toBeCloseTo(0, 6)
		expect(
			calculate({ ...form, futureChangePercent: comparison.breakEvenChangePercent - 1 })
				.advantage
		).toBeLessThan(0)
	})

	it('区分零市值恰好打平与即使零市值也占优', () => {
		const form = scenario({
			currentPriceWan: 12,
			monthlyRent: 10_000,
			futureChangePercent: -100
		})
		const tie = calculate(form)
		expect(tie.breakEvenPrice).toBe(0)
		expect(tie.holdWinsAtZero).toBe(false)
		expect(tie.advantage).toBe(0)

		const winner = calculate({ ...form, monthlyRent: 11_000 })
		expect(winner.breakEvenPrice).toBe(0)
		expect(winner.holdWinsAtZero).toBe(true)
		expect(winner.advantage).toBe(12_000)
	})
})

describe('资产明细与房价情景', () => {
	const form = scenario({
		principalWan: 12,
		loanMonths: 24,
		ownerMonthly: 100,
		monthlyRent: 1000,
		saleCostPercent: 2,
		settlementFee: 800,
		depositMonths: 2,
		moveCost: 300,
		futureChangePercent: -10
	})

	it.each([0, 5, -5])(
		'年化收益 %s%% 时各项现金流可独立还原两边期末净资产',
		(investmentPercent) => {
			const result = calculate({ ...form, investmentPercent })
			const { analysis } = result
			const annualRate = investmentPercent / 100
			const monthlyRate = Math.expm1(Math.log1p(annualRate) / 12)
			const annuityFactor = annualRate === 0 ? 12 : annualRate / monthlyRate
			// 持有每月支出 5100 元；转租的起始账户从卖房净款扣除押金和搬家费。
			const holdEffect = -5100 * (annuityFactor - 12)
			const sellEffect = (859_200 - 2000 - 300) * annualRate - 1000 * (annuityFactor - 12)
			expect(result.sellNowCash).toBe(859_200)
			expect(analysis).toMatchObject({
				principalRepaid: 60_000,
				ownerCostPaid: 1200,
				holdOutlay: 61_200,
				rentOutlay: 12_300
			})
			expect(result.holdEquity).toBe(840_000)
			expect(analysis.holdInvestmentEffect).toBeCloseTo(holdEffect, 6)
			expect(analysis.sellInvestmentEffect).toBeCloseTo(sellEffect, 6)
			expect(result.holdWealth).toBeCloseTo(
				result.holdEquity - analysis.holdOutlay + holdEffect,
				6
			)
			expect(result.sellWealth).toBeCloseTo(
				result.sellNowCash - analysis.rentOutlay + sellEffect,
				6
			)
		}
	)

	it('固定五档房价的金额和优势与逐档测算一致，调整当前假设保留固定行', () => {
		const { priceScenarios } = calculate(form)
		expect(priceScenarios.map((row) => row.changePercent)).toEqual([-10, -5, 0, 5, 10])
		for (const row of priceScenarios) {
			const projected = calculate({ ...form, futureChangePercent: row.changePercent })
			expect(row.price).toBeCloseTo(projected.futurePrice, 6)
			expect(row.advantage).toBeCloseTo(projected.advantage, 6)
		}
		expect(calculate({ ...form, futureChangePercent: 32.7 }).priceScenarios).toEqual(
			priceScenarios
		)
	})

	it.each([
		[0, 3000],
		[5, 3000],
		[-5, -3000]
	])(
		'纳入家庭预算时，年化 %s%% 和每月结余 %s 元按相同时点计入双方资产',
		(rate, monthlyBudget) => {
			const parameters = {
				...form,
				investmentPercent: rate,
				startingCashWan: 5,
				monthlyBudget
			}
			const housingOnly = calculate(parameters)
			const family = calculate({ ...parameters, showLiquidity: true })
			const annualRate = rate / 100
			const annuityFactor =
				rate === 0 ? 12 : annualRate / Math.expm1(Math.log1p(annualRate) / 12)
			const commonFinalCash = 50_000 * (1 + annualRate) + monthlyBudget * annuityFactor
			const contributions = 50_000 + monthlyBudget * 12
			expect(housingOnly.commonCashContributions).toBe(0)
			expect(family.commonCashContributions).toBe(contributions)
			expect(family.holdCash - housingOnly.holdCash).toBeCloseTo(commonFinalCash, 6)
			expect(family.sellCash - housingOnly.sellCash).toBeCloseTo(commonFinalCash, 6)
			expect(family.holdCash).toBeCloseTo(
				contributions - family.analysis.holdOutlay + family.analysis.holdInvestmentEffect,
				6
			)
			expect(family.sellCash).toBeCloseTo(
				contributions +
					family.sellNowCash -
					family.deposit -
					family.analysis.rentOutlay +
					family.analysis.sellInvestmentEffect,
				6
			)
			expect(family.holdWealth).toBeCloseTo(
				family.holdCash + family.futurePrice - family.remainingLoan,
				6
			)
			expect(family.sellWealth).toBeCloseTo(family.sellCash + family.deposit, 6)
			expect(family.advantage).toBeCloseTo(family.holdWealth - family.sellWealth, 6)
			expect(family.breakEvenPrice).toBe(housingOnly.breakEvenPrice)
			expect(family.priceScenarios).toEqual(housingOnly.priceScenarios)
			expect(family.analysis.gainFactors).toEqual(housingOnly.analysis.gainFactors)
		}
	)
})

describe('按历史购房还款推算贷款余额', () => {
	const historyForm = {
		loanInputMode: 'history',
		originalPriceWan: 120,
		downPaymentWan: 35,
		repaidPrincipalWan: 25,
		paidInterestWan: 8
	}

	it('余额填法使用手动输入，历史填法用首付及已还本金推算', () => {
		const form = scenario({ ...historyForm, principalWan: 5 })
		expect(getDecisionPrincipalWan(form)).toBe(60)
		expect(calculate(form).history).toEqual({
			purchasePrice: 1_200_000,
			downPayment: 350_000,
			originalLoan: 850_000,
			repaidPrincipal: 250_000,
			paidInterest: 80_000,
			paidToBank: 330_000,
			paidCash: 680_000
		})
		const manual = { ...form, loanInputMode: 'balance' }
		expect(getDecisionPrincipalWan(manual)).toBe(5)
		expect(calculate(manual).principal).toBe(50_000)
		expect(calculate(manual).history).toBeNull()
	})

	it('相同有效余额下，两种填法产生相同的全部前瞻测算', () => {
		const form = scenario({
			...historyForm,
			mortgagePercent: 5,
			settlementFee: 3000,
			investmentPercent: 2
		})
		const historical = calculate(form)
		const manual = calculate({ ...form, loanInputMode: 'balance', principalWan: 60 })
		expect({ ...historical, history: null }).toEqual(manual)
		expect(historical.principal).toBe(600_000)
		expect(historical.sellNowCash).toBe(397_000)
		expect(historical.nextMortgage.interest).toBeCloseTo(2500, 6)
	})

	it('利息未知时保留空值，明确为零时仍能计算已还银行与现金支出', () => {
		const form = scenario({ ...historyForm, paidInterestWan: null })
		const unknown = calculate(form)
		const zero = calculate({ ...form, paidInterestWan: 0 })
		expect(unknown.history).toMatchObject({
			paidInterest: null,
			paidToBank: null,
			paidCash: null
		})
		expect(zero.history).toMatchObject({
			paidInterest: 0,
			paidToBank: 250_000,
			paidCash: 600_000
		})
		expect(unknown.advantage).toBe(zero.advantage)
		expect(unknown.breakEvenPrice).toBe(zero.breakEvenPrice)
	})

	it('以元计算历史金额，已还清时忽略贷款条件', () => {
		const form = scenario({
			...historyForm,
			originalPriceWan: 0.00024,
			downPaymentWan: 0.00008,
			repaidPrincipalWan: 0.00008,
			principalWan: 90,
			loanMonths: 0,
			mortgagePercent: -1,
			settlementFee: 500,
			paidInterestWan: 0
		})
		expect(getDecisionPrincipalWan(form)).toBe(0)
		const result = calculate(form)
		expect(result.principal).toBe(0)
		expect(result.remainingLoan).toBe(0)
		expect(result.settlementFee).toBe(0)
		expect(result.analysis.principalRepaid).toBe(0)
		expect(result.analysis.holdOutlay).toBe(0)
		expect(result.history).toMatchObject({
			purchasePrice: 2,
			downPayment: 1,
			repaidPrincipal: 1,
			paidCash: 2
		})
		expect(result.nextMortgage).toEqual({ payment: 0, principal: 0, interest: 0 })
	})

	it('未清贷时校验推算余额所需的贷款条件', () => {
		const form = scenario({ ...historyForm, principalWan: 0, loanMonths: 0 })
		expect(getDecisionPrincipalWan(form)).toBe(60)
		expect(compareDecision(form)).toMatchObject({
			ok: false,
			errors: [expect.stringContaining('期限')]
		})
	})

	it.each([
		{ loanInputMode: 'unknown' },
		{ originalPriceWan: 0 },
		{ downPaymentWan: -1 },
		{ downPaymentWan: 121 },
		{ repaidPrincipalWan: -1 },
		{ repaidPrincipalWan: 86 },
		{ paidInterestWan: -1 },
		{ paidInterestWan: '0' }
	])('拒绝不合法的历史金额或模式 %#', (fields) => {
		const form = scenario({ ...historyForm, ...fields })
		expect(getDecisionPrincipalWan(form)).toBeNull()
		expect(compareDecision(form).ok).toBe(false)
	})
})

describe('方案校验', () => {
	it('逐项拒绝缺字段的已保存方案', () => {
		for (const key of Object.keys(defaultDecisionForm())) {
			const incomplete = defaultDecisionForm()
			delete incomplete[key]
			expect(compareDecision(incomplete).ok, key).toBe(false)
		}
	})

	it.each([
		null,
		'invalid',
		[],
		scenario({ monthlyRent: '1600' }),
		scenario({ principalWan: Infinity }),
		scenario({ principalWan: { toString: null } }),
		scenario({ mortgagePercent: NaN }),
		scenario({ repaymentType: 'other' }),
		scenario({ years: 0 }),
		scenario({ years: 2.5 }),
		scenario({ principalWan: 12, loanMonths: 0 }),
		scenario({ futureChangePercent: -101 }),
		scenario({ depositMonths: -1 }),
		scenario({ saleCostPercent: 100 }),
		scenario({ investmentPercent: -100 })
	])('拒绝无效方案 %#', (form) => {
		const result = compareDecision(form)
		expect(result).toMatchObject({
			ok: false,
			errors: expect.arrayContaining([expect.any(String)])
		})
	})
})

function event(overrides = {}) {
	return {
		label: '维修',
		side: 'hold',
		direction: 'expense',
		amount: 100,
		month: 0,
		frequency: 'once',
		endMonth: null,
		...overrides
	}
}

describe('出售及结清费用', () => {
	const itemized = scenario({
		saleFeeMode: 'itemized',
		saleCostPercent: 9,
		nowBrokerPercent: 2,
		nowTaxPercent: 3,
		nowSaleFixed: 1000,
		principalWan: 12,
		loanMonths: 24,
		settlementFee: 100,
		futureChangePercent: -10
	})

	it('现在交易的中介、税费和结清费只扣一次，持有到期按房屋净值计入资产', () => {
		const data = calculate(itemized)
		expect(data.saleNowCosts).toEqual({
			total: 51_000,
			broker: 20_000,
			tax: 30_000,
			fixed: 1000
		})
		expect(data.sellNowCash).toBe(828_900)
		expect(data.remainingLoan).toBe(60_000)
		expect(data.holdEquity).toBe(840_000)
		expect(data.holdWealth).toBe(780_000)
		expect(data.breakEvenPrice).toBe(948_900)
		expect(
			calculate({ ...itemized, futureChangePercent: data.breakEvenChangePercent }).advantage
		).toBeCloseTo(0, 6)
		for (const row of data.priceScenarios) {
			expect(row.advantage).toBeCloseTo(
				calculate({ ...itemized, futureChangePercent: row.changePercent }).advantage,
				6
			)
		}
	})

	it('总费率模式忽略分项固定费和佣金税率，明细显示合计', () => {
		const data = calculate({ ...itemized, saleFeeMode: 'total' })
		expect(data.saleNowCosts).toEqual({ total: 90_000, broker: null, tax: null, fixed: null })
	})

	it.each(['total', 'itemized'])(
		'旧版 %s 方案保留原始输入，期末出售费用不再影响测算',
		(saleFeeMode) => {
			const baseline = { ...itemized, saleFeeMode }
			const saved = {
				...baseline,
				laterSaleCostPercent: 12,
				laterBrokerPercent: 1,
				laterTaxPercent: 4,
				laterSaleFixed: 2000,
				laterSettlementFee: 800
			}
			const migrated = upgradeDecisionForm(saved)
			expect(migrated).not.toBeNull()
			expect(calculate(migrated)).toEqual(calculate(baseline))
		}
	)
})

describe('额外收支与资金归因', () => {
	it('第0个月立即入账、月末入账后再计息、每年从起始月重复且含结束月', () => {
		const form = scenario({
			years: 2,
			investmentPercent: 10,
			ownerMonthly: 100,
			ownerGrowthPercent: 10,
			rentBrokerFee: 300,
			events: [
				event(),
				event({
					direction: 'income',
					amount: 10,
					month: 1,
					frequency: 'monthly',
					endMonth: 3
				}),
				event({ side: 'sell', amount: 80, frequency: 'yearly' }),
				event({ side: 'sell', amount: 30, month: 25 })
			]
		})
		const data = calculate(form)
		const without = calculate({ ...form, events: [], rentBrokerFee: 0 })
		const factor = 1.1 ** (1 / 12)
		expect(data.analysis.holdExtraNet).toBe(70)
		expect(data.analysis.sellExtraNet).toBe(240)
		expect(data.analysis.ownerCostPaid).toBeCloseTo(2520, 6)
		expect(data.analysis.holdOutlay).toBeCloseTo(2590, 6)
		expect(data.analysis.rentOutlay).toBe(540)
		expect(data.holdWealth - without.holdWealth).toBeCloseTo(
			-100 * 1.1 ** 2 + 10 * (factor ** 23 + factor ** 22 + factor ** 21),
			6
		)
		expect(data.sellWealth - without.sellWealth).toBeCloseTo(
			-300 * 1.1 ** 2 - 80 * (1.1 ** 2 + 1.1 + 1),
			6
		)
	})

	it('组合贷、调息及提前还本后，拆项相加仍等于两方案差额，额外还本只搬动本金', () => {
		const form = scenario({
			principalWan: 15,
			loanMonths: 36,
			mortgagePercent: 3,
			secondPrincipalWan: 3,
			secondLoanMonths: 24,
			secondMortgagePercent: 2,
			rateChangeMonth: 5,
			newMortgagePercent: 4,
			prepayMonth: 1,
			prepayWan: 2,
			prepayFee: 125,
			futureChangePercent: 5,
			monthlyRent: 1000,
			depositMonths: 2,
			rentBrokerFee: 1500,
			moveCost: 200,
			ownerMonthly: 50,
			settlementFee: 100,
			investmentPercent: -3,
			events: [
				event({ amount: 6000 }),
				event({ side: 'sell', direction: 'income', amount: 100, month: 1 })
			]
		})
		const data = calculate(form)
		expect(data.nextExtraPrincipal).toBe(20_000)
		expect(data.analysis.prepaymentFees).toBe(125)
		expect(data.holdMonthly).toBeCloseTo(data.nextMortgage.payment + 20_000 + 125 + 50, 6)
		const factors = data.analysis.gainFactors.map((factor) => factor.amount)
		expect(factors).toHaveLength(6)
		expect(factors[0]).toBe(50_000)
		expect(factors[1]).toBe(100)
		expect(factors[2]).toBe(13_700)
		expect(factors[3]).toBeCloseTo(-(data.interestPaid + 600 + 125), 6)
		expect(factors[4]).toBe(-6100)
		expect(factors.reduce((sum, amount) => sum + amount, 0)).toBeCloseTo(data.advantage, 6)
	})

	it('结清前还本只计资金周转，不会被模型归为收益', () => {
		const result = calculate(
			scenario({
				principalWan: 24,
				loanMonths: 24,
				prepayMonth: 1,
				prepayWan: 23,
				prepayFee: 60
			})
		)
		expect(result.remainingLoan).toBe(0)
		expect(result.analysis.principalRepaid).toBe(240_000)
		expect(result.analysis.holdOutlay).toBe(240_060)
		expect(result.advantage).toBe(-60)
		expect(result.analysis.gainFactors.map((factor) => Math.abs(factor.amount))).toEqual([
			0, 0, 0, 60, 0
		])
	})

	it('流动资金从今天已发生的费用开始，房屋净值不计入可用现金', () => {
		const form = scenario({
			currentPriceWan: 0.1,
			ownerMonthly: 10,
			monthlyRent: 100,
			depositMonths: 1,
			rentBrokerFee: 100,
			startingCashWan: 0.01,
			showLiquidity: true,
			events: [event({ amount: 200 }), event({ side: 'sell', amount: 200, month: 1 })]
		})
		const result = calculate(form)
		expect(result.liquidity).toEqual({
			hold: { lowest: -220, firstShortMonth: 0 },
			sell: { lowest: -500, firstShortMonth: 8 }
		})
		expect(result.advantage).toBe(calculate({ ...form, showLiquidity: false }).advantage)
	})

	it.each([
		{ saleFeeMode: 'other' },
		{ saleFeeMode: 'itemized', nowBrokerPercent: 50, nowTaxPercent: 50 },
		{ saleFeeMode: 'itemized', nowSaleFixed: -1 },
		{ rentBrokerFee: -1 },
		{ events: null },
		{ events: Array(25).fill(event()) },
		{ events: [event({ label: ' ' })] },
		{ events: [event({ side: 'other' })] },
		{ events: [event({ direction: 'other' })] },
		{ events: [event({ amount: '50' })] },
		{ events: [event({ month: 481 })] },
		{ events: [event({ endMonth: 1, month: 2 })] },
		{ events: [event({ frequency: 'daily' })] },
		{
			loanInputMode: 'history',
			originalPriceWan: 100,
			downPaymentWan: 100,
			paidInterestWan: 0.1
		}
	])('拒绝无效的费用、现金流或全款历史 %#', (fields) => {
		expect(compareDecision(scenario(fields)).ok).toBe(false)
	})
})

describe('已保存处置方案升级', () => {
	it('保存旧总费率及其他原值，新扩展默认不产生现金流', () => {
		const original = scenario({
			principalWan: 15,
			originalPriceWan: 120,
			saleCostPercent: 1.7,
			laterSaleCostPercent: 2.4,
			moveCost: 1100,
			settlementFee: 500
		})
		const previous = { ...original }
		for (const key of [
			...Object.keys(costDefaults()),
			...Object.keys(mortgageOptionDefaults()),
			...Object.keys(liquidityDefaults())
		])
			delete previous[key]
		const migrated = upgradeDecisionForm(previous)
		expect(migrated).toEqual(original)
		expect(calculate(migrated)).toEqual(calculate(original))
		expect(previous).not.toHaveProperty('saleFeeMode')
		const oldest = { ...previous }
		for (const key of [
			'loanInputMode',
			'downPaymentWan',
			'repaidPrincipalWan',
			'paidInterestWan'
		])
			delete oldest[key]
		expect(upgradeDecisionForm(oldest)).toEqual(original)
		delete oldest.monthlyRent
		expect(upgradeDecisionForm(oldest)).toBeNull()
		expect(upgradeDecisionForm({ ...previous, years: '7' })).toBeNull()
		expect(upgradeDecisionForm(null)).toBeNull()
	})
})
