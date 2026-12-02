import { describe, expect, it } from 'vitest'
import { mortgageSplit } from '../src/utils/housingCompare.js'
import {
	createDecisionMortgagePlan,
	mortgageOptionDefaults,
	validateMortgageOptions
} from '../src/utils/decisionMortgage.js'

const primary = { loanMonths: 12, mortgagePercent: 12, repaymentType: 'equal-payment' }
function plan(totalPrincipal, overrides = {}) {
	const form = { ...primary, ...mortgageOptionDefaults(), ...overrides }
	expect(validateMortgageOptions(form, totalPrincipal)).toEqual([])
	return createDecisionMortgagePlan(form, totalPrincipal)
}
function checkBalanced(rows, initial) {
	let outstanding = initial
	for (const row of rows) {
		expect(row.principal + row.interest).toBeCloseTo(row.payment, 5)
		expect(row.regularPayment + row.extraPrincipal).toBeCloseTo(row.payment, 5)
		expect(outstanding - row.principal).toBeCloseTo(row.remaining, 5)
		expect(row.remaining).toBeGreaterThanOrEqual(0)
		outstanding = row.remaining
	}
	expect(outstanding).toBe(0)
}

describe('持有房贷逐月计划', () => {
	it.each(['equal-payment', 'equal-principal'])('保持单笔 %s 的贷款合同口径', (type) => {
		const form = { ...primary, repaymentType: type }
		// 高级字段出现之前保存的记录仍可直接使用。
		expect(validateMortgageOptions(form, 120_000)).toEqual([])
		const rows = createDecisionMortgagePlan(form, 120_000)
		checkBalanced(rows, 120_000)
		expect(rows).toHaveLength(12)
		rows.forEach((row, index) => {
			expect(row).toMatchObject(mortgageSplit(120_000, 0.12, 12, index + 1, type))
			expect(row.fee).toBe(0)
		})
	})
	it('分别计息并于各自的到期月份结清两笔贷款', () => {
		const rows = plan(120_000, {
			loanMonths: 3,
			repaymentType: 'equal-principal',
			secondPrincipalWan: 6,
			secondMortgagePercent: 0,
			secondLoanMonths: 6,
			secondRepaymentType: 'equal-payment'
		})
		checkBalanced(rows, 120_000)
		expect(rows).toHaveLength(6)
		expect(rows[0]).toMatchObject({
			principal: 30_000,
			interest: 600,
			payment: 30_600,
			remaining: 90_000
		})
		expect(rows[2].remaining).toBeCloseTo(30_000)
		expect(rows[3]).toMatchObject({ payment: 10_000, interest: 0 })
		const earlierSecond = plan(120_000, {
			mortgagePercent: 0,
			secondPrincipalWan: 6,
			secondLoanMonths: 1,
			secondMortgagePercent: 12
		})
		expect(earlierSecond[0].interest).toBe(600)
		expect(earlierSecond[1].interest).toBe(0)
		expect(earlierSecond[1].payment).toBe(5000)
	})
	it('零余额时可切回全款；全部余额划到第二笔时忽略主贷', () => {
		const dormant = { ...primary, prepayMonth: 99, secondPrincipalWan: 200 }
		expect(validateMortgageOptions(dormant, 0)).toEqual([])
		expect(createDecisionMortgagePlan(dormant, 0)).toEqual([])
		const onlySecond = plan(120_000, {
			loanMonths: 0,
			mortgagePercent: 0,
			secondPrincipalWan: 12,
			secondLoanMonths: 1,
			secondMortgagePercent: 12
		})
		expect(onlySecond).toHaveLength(1)
		expect(onlySecond[0]).toMatchObject({ payment: 121_200, interest: 1200, remaining: 0 })
	})
	it('无本金的分贷完全跳过，保留隐藏栏的旧值也不会产生虚假利息', () => {
		const single = plan(120_000, {
			secondPrincipalWan: 0,
			secondLoanMonths: 200,
			secondMortgagePercent: -2400
		})
		checkBalanced(single, 120_000)
		const onlySecond = plan(120_000, {
			loanMonths: 200,
			mortgagePercent: -2400,
			secondPrincipalWan: 12,
			secondLoanMonths: 2,
			secondMortgagePercent: 0
		})
		checkBalanced(onlySecond, 120_000)
		expect(onlySecond.map((month) => month.interest)).toEqual([0, 0])
	})

	it('指定月份月初重定价，剩余期限不变', () => {
		const rows = plan(120_000, {
			repaymentType: 'equal-principal',
			mortgagePercent: 0,
			rateChangeMonth: 3,
			newMortgagePercent: 12
		})
		checkBalanced(rows, 120_000)
		expect(rows[1].payment).toBe(10_000)
		expect(rows[2]).toMatchObject({ interest: 1000, principal: 10_000, payment: 11_000 })
		expect(rows[3].interest).toBe(900)
		const first = plan(120_000, {
			mortgagePercent: 0,
			rateChangeMonth: 1,
			newMortgagePercent: 12
		})
		expect(first[0].interest).toBe(1200)
		expect(first[11].payment).toBeCloseTo(first[0].payment, 6)
	})
	it('扣常规月供后提前还本，从下月重算并单列当期手续费', () => {
		const base = plan(120_000, { mortgagePercent: 0 })
		const rows = plan(120_000, {
			mortgagePercent: 0,
			prepayMonth: 2,
			prepayWan: 2,
			prepayFee: 300
		})
		checkBalanced(rows, 120_000)
		expect(rows[1]).toMatchObject({
			payment: 30_000,
			regularPayment: 10_000,
			extraPrincipal: 20_000,
			fee: 300,
			remaining: 80_000
		})
		expect(base[1].remaining - rows[1].remaining).toBeCloseTo(
			rows[1].payment - base[1].payment,
			7
		)
		expect(rows[2]).toMatchObject({ payment: 8000, fee: 0 })
		expect(rows).toHaveLength(12)
	})
	it('同一期先调息再还本，后续调息也以提前还本后的实际余额为准', () => {
		const same = plan(120_000, {
			loanMonths: 3,
			mortgagePercent: 0,
			rateChangeMonth: 2,
			newMortgagePercent: 12,
			prepayMonth: 2,
			prepayWan: 1,
			prepayFee: 150
		})
		checkBalanced(same, 120_000)
		expect(same[1].interest).toBeCloseTo(800, 7)
		expect(same[2].interest).toBeCloseTo(same[1].remaining * 0.01, 7)
		const later = plan(120_000, {
			mortgagePercent: 0,
			rateChangeMonth: 2,
			newMortgagePercent: 12,
			prepayMonth: 1,
			prepayWan: 1
		})
		expect(later[1].interest).toBeCloseTo(1000, 7)
	})
	it('提前结清主贷后只继续扣第二笔，或提前结束全部计划', () => {
		const rows = plan(60_000, {
			loanMonths: 2,
			mortgagePercent: 0,
			secondPrincipalWan: 2,
			secondLoanMonths: 4,
			secondMortgagePercent: 0,
			prepayMonth: 1,
			prepayWan: 2
		})
		expect(rows[0]).toMatchObject({ payment: 45_000, remaining: 15_000 })
		expect(rows[1].payment).toBe(5000)
		checkBalanced(rows, 60_000)
		expect(
			plan(40_000, { loanMonths: 2, mortgagePercent: 0, prepayMonth: 1, prepayWan: 2 })
		).toHaveLength(1)
	})
	it('只剩最后一期时只还当期本息，拒绝超过常规还款后的本金', () => {
		expect(plan(100_000, { loanMonths: 1 })[0]).toMatchObject({
			principal: 100_000,
			interest: 1000,
			payment: 101_000,
			remaining: 0
		})
		expect(
			validateMortgageOptions(
				{ ...primary, loanMonths: 1, prepayMonth: 1, prepayWan: 1 },
				100_000
			).join('')
		).toContain('当期月供后')
	})
	it.each([
		{ secondPrincipalWan: 13 },
		{ secondPrincipalWan: -0.1 },
		{ secondPrincipalWan: 0.000001 },
		{ secondPrincipalWan: 1, secondLoanMonths: 481 },
		{ secondPrincipalWan: 1, secondRepaymentType: 'unknown' },
		{ secondPrincipalWan: 1, secondMortgagePercent: -1 },
		{ secondPrincipalWan: 12, rateChangeMonth: 1 },
		{ rateChangeMonth: 1.5 },
		{ rateChangeMonth: 13 },
		{ rateChangeMonth: 1, newMortgagePercent: 30 },
		{ prepayMonth: 13 },
		{ prepayMonth: 1, prepayWan: 0 },
		{ prepayMonth: 11, prepayWan: 3 },
		{ prepayMonth: 6, prepayWan: 1, prepayFee: -10 },
		{ loanMonths: 2, mortgagePercent: 0, prepayMonth: 1, prepayWan: 6, rateChangeMonth: 2 }
	])('拒绝不成立的高级参数 %o', (overrides) => {
		expect(
			validateMortgageOptions({ ...primary, ...overrides }, 120_000).length
		).toBeGreaterThan(0)
	})
	it('用当期还款后的主贷余额而非组合贷总额校验还本上限', () => {
		expect(
			validateMortgageOptions(
				{
					...primary,
					loanMonths: 2,
					mortgagePercent: 0,
					secondPrincipalWan: 10,
					prepayMonth: 1,
					prepayWan: 1.01
				},
				120_000
			).join('')
		).toContain('10,000.00 元')
	})
	it('单期、零息与极小利率的等额本息保持稳定', () => {
		const loan = 20_000_000,
			term = 360,
			tinyRate = 1.1e-11
		const zero = mortgageSplit(loan, 0, term, term - 1, 'equal-payment')
		expect(zero.remaining).toBeCloseTo(loan / term, 7)
		const first = mortgageSplit(loan, tinyRate * 12, term, 1, 'equal-payment')
		const linear = (loan / term) * (1 + ((term + 1) * tinyRate) / 2)
		expect(first.payment).toBeCloseTo(linear, 7)
		const rows = plan(loan, { loanMonths: term, mortgagePercent: tinyRate * 1200 })
		checkBalanced(rows, loan)
		expect(rows[term - 2].remaining).toBeCloseTo(rows[term - 1].principal, 6)
	})
})
