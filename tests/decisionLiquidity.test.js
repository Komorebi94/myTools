import { describe, expect, it } from 'vitest'
import {
	createLiquidityTracker,
	liquidityDefaults,
	validateLiquidity
} from '../src/utils/decisionLiquidity'

describe('家庭现金周转', () => {
	const terms = {
		...liquidityDefaults(),
		showLiquidity: true,
		startingCashWan: 1,
		monthlyBudget: 1000
	}
	it('考虑今天的补款和各月收支，保留首次缺口及最大缺口', () => {
		const tracker = createLiquidityTracker(terms, { holdInitial: 0, sellInitial: -11_000 })
		tracker.advance(1, 7000, -5000)
		tracker.advance(2, 7000, 500)
		tracker.advance(3, -6000, 0)
		expect(tracker.result()).toEqual({
			hold: { lowest: -2000, firstShortMonth: 2 },
			sell: { lowest: -1000, firstShortMonth: 0 }
		})
	})
	it('刚好用完资金时仍可支付，月度负结余会继续消耗本金', () => {
		const tracker = createLiquidityTracker(
			{ ...terms, monthlyBudget: -1000 },
			{ holdInitial: 0, sellInitial: 0 }
		)
		tracker.advance(1, 9000, 100)
		expect(tracker.result().hold).toEqual({ lowest: 0, firstShortMonth: null })
		tracker.advance(2, 1, 100)
		expect(tracker.result().hold.firstShortMonth).toBe(2)
		expect(tracker.result().sell.firstShortMonth).toBeNull()
	})
	it('默认不估算资金缺口，录入有限的家庭预算后才启用', () => {
		expect(
			createLiquidityTracker(liquidityDefaults(), { holdInitial: 0, sellInitial: 0 })
		).toBeNull()
		expect(validateLiquidity(terms)).toEqual([])
		expect(validateLiquidity({ ...terms, showLiquidity: false, startingCashWan: -1 })).toEqual(
			[]
		)
		expect(
			validateLiquidity({ ...terms, startingCashWan: -1, monthlyBudget: Infinity })
		).toHaveLength(2)
	})
})
