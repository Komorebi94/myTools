import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareHousing, netWorthAtPropertyValue } from '../src/utils/housingCompare.js'
import { defaultForm, loadForm, parseStoredForm, toCompareInput } from '../src/utils/housingForm.js'
import { parseDecimal } from '../src/utils/housingFormat.js'
import { breakEvenParagraphs } from '../src/utils/housingNarration.js'

function cashPurchase(overrides = {}) {
	return {
		years: 10,
		exitMode: 'sell',
		purchasePrice: 1_000_000,
		downPaymentRatio: 1,
		loanYears: 30,
		mortgageAnnualRate: 0,
		repaymentType: 'equal-payment',
		purchaseTaxRate: 0,
		maintenanceFund: 0,
		buyerAgentRate: 0,
		otherPurchaseCost: 0,
		renovationCost: 0,
		renovationRecoveryRate: 0,
		ownerMonthlyCost: 0,
		ownerCostGrowthAnnual: 0,
		buyerMonthlySaving: 0,
		monthlyRent: 0,
		rentGrowthAnnual: 0,
		depositMonths: 0,
		renterUpfrontFee: 0,
		renterMonthlyExtra: 0,
		renterMonthlySaving: 0,
		rentMoveYears: 0,
		savings: null,
		investmentAnnualRate: 0,
		priceGrowthAnnual: 0,
		sellingCostRate: 0,
		...overrides
	}
}

function unwrap(input) {
	const result = compareHousing(input)
	if (!result.ok) throw new Error(result.errors.join('\n'))
	return result.data
}

describe('parseDecimal', () => {
	it('reads plain numbers, percents, and thousands separators', () => {
		expect(parseDecimal('3.5%')).toBe(3.5)
		expect(parseDecimal('1,234.5')).toBe(1234.5)
		expect(parseDecimal(' 3. ')).toBe(3)
		expect(parseDecimal('abc')).toBeNull()
		expect(parseDecimal('')).toBeNull()
	})
})

describe('compareHousing', () => {
	it('ties when rent, return, growth, and costs are all zero', () => {
		const result = unwrap(cashPurchase())
		expect(result.terminal.advantage).toBeCloseTo(0, 4)
		expect(result.terminal.leader).toBe('tie')
		expect(result.summary).toBe('这 10 年里，两边净资产几乎一样。')
		expect(breakEvenParagraphs(result).join('')).toContain('维持')
		expect(breakEvenParagraphs(result).join('')).toContain('几乎重合')
	})

	it('gives the buyer exactly the rent the renter paid when nothing else changes', () => {
		const result = unwrap(cashPurchase({ years: 3, monthlyRent: 1000 }))
		result.series.forEach((point, index) => {
			const year = index + 1
			expect(point.buyerNetWorth).toBeCloseTo(1_000_000, 2)
			expect(point.renterNetWorth).toBeCloseTo(1_000_000 - 12_000 * year, 2)
			expect(point.advantage).toBeCloseTo(12_000 * year, 2)
		})
		expect(result.summary).toBe('这 3 年里，买房的净资产一直更高。')
		expect(result.breakEven?.propertyValue).toBeCloseTo(1_000_000 - 36_000, 2)
	})

	it('compounds savings at the stated annual rate', () => {
		const result = unwrap(cashPurchase({ years: 1, investmentAnnualRate: 0.1 }))
		expect(result.terminal.advantage).toBeCloseTo(-100_000, 2)
		expect(result.breakEven?.propertyValue).toBeCloseTo(1_100_000, 2)
		expect(result.breakEven?.changeRate).toBeCloseTo(0.1, 6)
		expect(result.breakEven?.annualGrowth).toBeCloseTo(0.1, 6)
		const text = breakEvenParagraphs(result).join('')
		expect(text).toContain('至少涨')
		expect(text).toContain('10.0%')
		expect(text).toContain('还差')
	})

	it('says how far the price can fall before buying loses', () => {
		const result = unwrap(cashPurchase({ years: 1, monthlyRent: 10_000 }))
		expect(result.terminal.advantage).toBeCloseTo(120_000, 2)
		expect(result.breakEven?.propertyValue).toBeCloseTo(880_000, 2)
		expect(result.breakEven?.changeRate).toBeCloseTo(-0.12, 6)
		const text = breakEvenParagraphs(result).join('')
		expect(text).toContain('最多跌')
		expect(text).toContain('12.0%')
		expect(text).toContain('还能再跌')
		expect(text).toContain('12.00 万')
	})

	it('solves a break-even price that actually ties the two net worths', () => {
		const result = unwrap(
			cashPurchase({
				years: 5,
				monthlyRent: 4000,
				investmentAnnualRate: 0.03,
				sellingCostRate: 0.02,
				renovationCost: 50_000,
				renovationRecoveryRate: 0.2,
				purchaseTaxRate: 0.01,
				savings: 2_000_000
			})
		)
		const breakEven = result.breakEven
		expect(breakEven).not.toBeNull()
		if (!breakEven) return
		expect(breakEven.buyerWinsAtZero).toBe(false)
		expect(netWorthAtPropertyValue(result, breakEven.propertyValue).advantage).toBeCloseTo(0, 2)
		expect(
			netWorthAtPropertyValue(result, breakEven.propertyValue * 0.9).advantage
		).toBeLessThan(0)
		expect(
			netWorthAtPropertyValue(result, breakEven.propertyValue * 1.1).advantage
		).toBeGreaterThan(0)
	})

	it('keeps buying ahead even at a zero sale price when rent destroys the alternative', () => {
		const result = unwrap(cashPurchase({ years: 1, monthlyRent: 100_000 }))
		expect(result.breakEven?.buyerWinsAtZero).toBe(true)
		expect(breakEvenParagraphs(result)[0]).toContain('变成 0')
	})

	it('charges selling cost only when the home is sold', () => {
		const sell = unwrap(cashPurchase({ sellingCostRate: 0.03, exitMode: 'sell' }))
		const hold = unwrap(cashPurchase({ sellingCostRate: 0.03, exitMode: 'hold' }))
		expect(hold.terminal.buyerNetWorth - sell.terminal.buyerNetWorth).toBeCloseTo(30_000, 2)
	})

	it('treats purchase tax and unrecovered renovation as money the buyer does not get back', () => {
		const base = unwrap(cashPurchase({ savings: 2_000_000, years: 3 }))
		const taxed = unwrap(cashPurchase({ savings: 2_000_000, years: 3, purchaseTaxRate: 0.01 }))
		expect(taxed.terminal.buyerNetWorth).toBeCloseTo(2_000_000 - 10_000, 2)
		expect(taxed.terminal.renterNetWorth).toBeCloseTo(2_000_000, 2)

		const renovated = unwrap(
			cashPurchase({
				savings: 2_000_000,
				years: 3,
				renovationCost: 80_000,
				renovationRecoveryRate: 0
			})
		)
		expect(base.terminal.advantage - renovated.terminal.advantage).toBeCloseTo(80_000, 2)

		const recovered = unwrap(
			cashPurchase({
				savings: 2_000_000,
				years: 3,
				renovationCost: 80_000,
				renovationRecoveryRate: 1,
				exitMode: 'hold'
			})
		)
		expect(recovered.terminal.advantage).toBeCloseTo(base.terminal.advantage, 2)
	})

	it('grows rent once a year and charges one month when the lease turns over', () => {
		const grown = unwrap(cashPurchase({ years: 2, monthlyRent: 1000, rentGrowthAnnual: 0.1 }))
		expect(grown.cash.rentPaid).toBeCloseTo(25_200, 2)
		expect(grown.terminal.renterNetWorth).toBeCloseTo(1_000_000 - 25_200, 2)

		const stayed = unwrap(cashPurchase({ years: 4, monthlyRent: 1000 }))
		const moved = unwrap(cashPurchase({ years: 4, monthlyRent: 1000, rentMoveYears: 2 }))
		expect(moved.cash.moveCostPaid).toBeCloseTo(1000, 2)
		expect(moved.terminal.advantage - stayed.terminal.advantage).toBeCloseTo(1000, 2)
	})

	it("charges the deposit's forgone investment return and returns the principal", () => {
		const shared = {
			years: 1,
			monthlyRent: 1000,
			investmentAnnualRate: 0.1,
			savings: 2_000_000
		}
		const locked = unwrap(cashPurchase({ ...shared, depositMonths: 2 }))
		const free = unwrap(cashPurchase({ ...shared, depositMonths: 0 }))
		expect(free.terminal.renterNetWorth - locked.terminal.renterNetWorth).toBeCloseTo(200, 2)
	})

	it('matches equal-principal interest and keeps equal-payment interest higher', () => {
		const principal = unwrap(
			cashPurchase({
				years: 1,
				purchasePrice: 120_000,
				downPaymentRatio: 0,
				loanYears: 1,
				mortgageAnnualRate: 0.12,
				repaymentType: 'equal-principal'
			})
		)
		expect(principal.mortgage.interestPaid).toBeCloseTo(7800, 2)
		expect(principal.mortgage.remaining).toBeCloseTo(0, 4)
		expect(principal.mortgage.firstPayment).toBeCloseTo(11_200, 2)
		expect(principal.mortgage.lastPayment).toBeCloseTo(10_100, 2)
		expect(principal.terminal.advantage).toBeCloseTo(-7800, 2)
		expect(principal.breakEven?.propertyValue).toBeCloseTo(127_800, 2)

		const annuity = unwrap(
			cashPurchase({
				years: 1,
				purchasePrice: 120_000,
				downPaymentRatio: 0,
				loanYears: 1,
				mortgageAnnualRate: 0.12,
				repaymentType: 'equal-payment'
			})
		)
		expect(annuity.mortgage.interestPaid).toBeGreaterThan(principal.mortgage.interestPaid)
		expect(annuity.mortgage.remaining).toBeCloseTo(0, 2)
	})

	it('pays principal down faster with equal principal than with equal payment', () => {
		const shared = {
			years: 10,
			purchasePrice: 1_000_000,
			downPaymentRatio: 0.3,
			loanYears: 30,
			mortgageAnnualRate: 0.035,
			savings: 5_000_000
		}
		const annuity = unwrap(cashPurchase({ ...shared, repaymentType: 'equal-payment' }))
		const principal = unwrap(cashPurchase({ ...shared, repaymentType: 'equal-principal' }))
		expect(principal.mortgage.interestPaid).toBeLessThan(annuity.mortgage.interestPaid)
		expect(principal.mortgage.remaining).toBeLessThan(annuity.mortgage.remaining)
		expect(principal.mortgage.firstPayment).toBeGreaterThan(annuity.mortgage.firstPayment)
		expect(annuity.mortgage.principalPaid + annuity.mortgage.remaining).toBeCloseTo(700_000, 2)
	})

	it('does not change the result when custom savings equals the automatic upfront cash', () => {
		const auto = unwrap(
			cashPurchase({ years: 4, monthlyRent: 3000, investmentAnnualRate: 0.02 })
		)
		const custom = unwrap(
			cashPurchase({
				years: 4,
				monthlyRent: 3000,
				investmentAnnualRate: 0.02,
				savings: auto.purchase.upfront
			})
		)
		expect(custom.terminal.advantage).toBeCloseTo(auto.terminal.advantage, 4)
	})

	it('keeps renter wealth fixed and buyer wealth increasing as the terminal price rises', () => {
		const result = unwrap(
			cashPurchase({ years: 8, monthlyRent: 5000, investmentAnnualRate: 0.02 })
		)
		const assumed = result.sensitivity.find((row) => row.kind === 'assumed')
		expect(assumed?.buyerNetWorth).toBeCloseTo(result.terminal.buyerNetWorth, 4)
		const renterValues = new Set(result.sensitivity.map((row) => row.renterNetWorth.toFixed(4)))
		expect(renterValues.size).toBe(1)
		for (let index = 1; index < result.sensitivity.length; index += 1) {
			const previous = result.sensitivity[index - 1]
			const current = result.sensitivity[index]
			if (!previous || !current) continue
			expect(current.buyerNetWorth).toBeGreaterThan(previous.buyerNetWorth)
		}
	})

	it('rejects impossible years, leverage, and a down payment the savings cannot cover', () => {
		expect(compareHousing(cashPurchase({ years: 0 })).ok).toBe(false)
		expect(compareHousing(cashPurchase({ downPaymentRatio: 1.2 })).ok).toBe(false)
		expect(compareHousing(cashPurchase({ loanYears: -1, savings: 2_000_000 })).ok).toBe(false)
		expect(compareHousing(cashPurchase({ loanYears: 41, savings: 2_000_000 })).ok).toBe(false)
		const short = compareHousing(cashPurchase({ savings: 10 }))
		expect(short.ok).toBe(false)
		if (!short.ok) expect(short.errors[0]).toContain('存款不足')
	})

	it('accepts a zero loan term without changing an all-cash purchase', () => {
		const zero = unwrap(cashPurchase({ loanYears: 0 }))
		const thirty = unwrap(cashPurchase({ loanYears: 30 }))
		expect(zero.mortgage.monthsPaid).toBe(0)
		expect(zero.terminal.advantage).toBeCloseTo(thirty.terminal.advantage, 4)
		expect(zero.warnings.some((warning) => warning.includes('贷款年限'))).toBe(false)
	})

	it('keeps an outstanding loan unpaid when the term is zero', () => {
		const result = unwrap(
			cashPurchase({
				years: 1,
				loanYears: 0,
				downPaymentRatio: 0.5,
				mortgageAnnualRate: 0.12,
				savings: 2_000_000
			})
		)
		expect(result.mortgage.monthsPaid).toBe(0)
		expect(result.mortgage.interestPaid).toBe(0)
		expect(result.mortgage.remaining).toBeCloseTo(500_000, 2)
		expect(result.warnings.some((warning) => warning.includes('不还月供'))).toBe(true)
	})
})

describe('example form', () => {
	afterEach(() => vi.unstubAllGlobals())

	it('uses the seven-year, all-cash starter scenario', () => {
		const input = toCompareInput(defaultForm())
		expect(input).toMatchObject({
			years: 7,
			purchasePrice: 550_000,
			renovationCost: 20_000,
			ownerMonthlyCost: 100,
			monthlyRent: 1600,
			downPaymentRatio: 1,
			savings: null
		})
		expect(input.mortgageAnnualRate).toBeCloseTo(0.026, 8)
		expect(input.investmentAnnualRate).toBeCloseTo(0.015, 8)
		const result = unwrap(input)
		expect(result.purchase.loanAmount).toBe(0)
		expect(result.mortgage.firstPayment).toBe(0)
		expect(result.mortgage.interestPaid).toBe(0)
		expect(result.cash.firstMonthBuyer).toBe(100)
	})

	it('loads the example on a first visit and restores saved assumptions on later visits', () => {
		const getItem = vi.fn().mockReturnValue(null)
		vi.stubGlobal('localStorage', { getItem })
		expect(loadForm()).toEqual(defaultForm())

		const saved = {
			...defaultForm(),
			years: 10,
			purchasePriceWan: 300,
			renovationWan: 15,
			ownerMonthly: 400,
			monthlyRent: 6500,
			downPaymentPercent: 30,
			mortgagePercent: 3.5,
			investmentPercent: 2
		}
		getItem.mockReturnValue(JSON.stringify(saved))
		expect(loadForm()).toEqual(saved)
	})

	it('rejects stored values that are not a complete form', () => {
		expect(parseStoredForm(defaultForm())).toEqual(defaultForm())
		expect(parseStoredForm(null)).toBeNull()
		expect(parseStoredForm({ ...defaultForm(), years: '10' })).toBeNull()
		expect(parseStoredForm({ ...defaultForm(), exitMode: 'lease' })).toBeNull()
	})
})
