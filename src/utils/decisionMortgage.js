import { mortgageSplit } from './housingCompare'
import { formatNumber, wanToYuan } from './housingFormat'

const zeroSplit = { principal: 0, interest: 0, payment: 0, remaining: 0 }

export function mortgageOptionDefaults() {
	return {
		secondPrincipalWan: 0,
		secondMortgagePercent: 3.05,
		secondLoanMonths: 200,
		secondRepaymentType: 'equal-payment',
		rateChangeMonth: 0,
		newMortgagePercent: 3.05,
		prepayMonth: 0,
		prepayWan: 0,
		prepayFee: 0
	}
}

function inRange(value, max) {
	return Number.isFinite(value) && value >= 0 && value <= max
}

function validMonth(month, max) {
	return Number.isInteger(month) && inRange(month, max)
}

function validType(type) {
	return type === 'equal-payment' || type === 'equal-principal'
}

function principalTolerance(balance) {
	return Math.max(1e-7, balance * Number.EPSILON * 32)
}

// 以每次调息或额外还本后的余额为新起点，沿用原到期月份。
function regularSplit(segment, month, term, type) {
	return mortgageSplit(
		segment.balance,
		segment.rate,
		term - segment.start + 1,
		month - segment.start + 1,
		type
	)
}

function originalSegment(form, principal) {
	return { balance: principal, rate: form.mortgagePercent / 100, start: 1 }
}

function repricedSegment(form, balance) {
	return { balance, rate: form.newMortgagePercent / 100, start: form.rateChangeMonth }
}

function balanceAfterScheduledPayment(form, mainPrincipal) {
	let segment = originalSegment(form, mainPrincipal)
	if (form.rateChangeMonth > 0 && form.rateChangeMonth <= form.prepayMonth) {
		const previous = regularSplit(
			segment,
			form.rateChangeMonth - 1,
			form.loanMonths,
			form.repaymentType
		)
		segment = repricedSegment(form, previous.remaining)
	}
	return regularSplit(segment, form.prepayMonth, form.loanMonths, form.repaymentType).remaining
}

export function validateMortgageOptions(input, totalPrincipal) {
	if (!inRange(totalPrincipal, 100_000_000_000)) return ['请核对当前剩余贷款本金']
	if (totalPrincipal === 0) return []
	const form = { ...mortgageOptionDefaults(), ...input }
	const errors = []
	const second = wanToYuan(form.secondPrincipalWan)
	if (!inRange(form.secondPrincipalWan, 10_000_000) || second > totalPrincipal) {
		errors.push('第二笔余额不能为负或超过两笔贷款总余额')
	} else if (form.secondPrincipalWan > 0 && second === 0) {
		errors.push('启用第二笔贷款时，余额须至少为 1 元')
	}
	if (second > 0) {
		if (!validMonth(form.secondLoanMonths, 480) || form.secondLoanMonths === 0) {
			errors.push('第二笔贷款期限须为 1 到 480 个月的整数')
		}
		if (!inRange(form.secondMortgagePercent, 20)) errors.push('第二笔贷款年利率须为 0% 到 20%')
		if (!validType(form.secondRepaymentType)) errors.push('请选择第二笔的还款方式')
	}

	const mainPrincipal = totalPrincipal - second
	const maxMonth = mainPrincipal > 0 ? form.loanMonths : 0
	if (form.rateChangeMonth !== 0 && !validMonth(form.rateChangeMonth, maxMonth))
		errors.push('调息月份须为 0 或主贷剩余期数内的整数')
	if (form.rateChangeMonth > 0 && !inRange(form.newMortgagePercent, 20)) {
		errors.push('调息后的主贷年利率须为 0% 到 20%')
	}
	if (form.prepayMonth !== 0 && !validMonth(form.prepayMonth, maxMonth))
		errors.push('提前还本月份须为 0 或主贷剩余期数内的整数')
	if (form.prepayMonth > 0) {
		const extra = wanToYuan(form.prepayWan)
		if (!inRange(form.prepayWan, 10_000_000) || extra < 1)
			errors.push('提前还本金额须至少为 1 元，且不超过 1000 亿元')
		if (!inRange(form.prepayFee, 100_000_000)) errors.push('提前还本手续费须在 0 到 1 亿元之间')
		if (
			!errors.length &&
			validMonth(form.loanMonths, 480) &&
			inRange(form.mortgagePercent, 20) &&
			validType(form.repaymentType)
		) {
			const available = balanceAfterScheduledPayment(form, mainPrincipal)
			if (extra > available + principalTolerance(available)) {
				errors.push(
					`提前还本金额超过当期月供后的主贷本金余额（${formatNumber(available, 2)} 元）`
				)
			} else if (
				form.rateChangeMonth > form.prepayMonth &&
				Math.abs(extra - available) <= principalTolerance(available)
			) {
				errors.push('主贷将在调息前结清，请核对调息月份')
			}
		}
	}
	return errors
}

// 调用方先完成表单（含高级选项）校验。金额均为元，行号从下期月供开始。
export function createDecisionMortgagePlan(input, totalPrincipal) {
	if (totalPrincipal === 0) return []
	const form = { ...mortgageOptionDefaults(), ...input }
	const secondPrincipal = wanToYuan(form.secondPrincipalWan)
	let mainRemaining = totalPrincipal - secondPrincipal
	let segment = originalSegment(form, mainRemaining)
	const lastMonth = Math.max(
		mainRemaining > 0 ? form.loanMonths : 0,
		secondPrincipal > 0 ? form.secondLoanMonths : 0
	)
	const rows = []
	for (let month = 1; month <= lastMonth; month++) {
		if (month === form.rateChangeMonth) segment = repricedSegment(form, mainRemaining)
		const main =
			mainRemaining > 0
				? regularSplit(segment, month, form.loanMonths, form.repaymentType)
				: zeroSplit
		const second =
			secondPrincipal > 0
				? mortgageSplit(
						secondPrincipal,
						form.secondMortgagePercent / 100,
						form.secondLoanMonths,
						month,
						form.secondRepaymentType
					)
				: zeroSplit
		mainRemaining = main.remaining
		let extraPrincipal = 0
		let fee = 0
		if (month === form.prepayMonth) {
			const requested = wanToYuan(form.prepayWan)
			extraPrincipal =
				Math.abs(requested - mainRemaining) <= principalTolerance(mainRemaining)
					? mainRemaining
					: requested
			mainRemaining -= extraPrincipal
			fee = form.prepayFee
			segment = { balance: mainRemaining, rate: segment.rate, start: month + 1 }
		}
		const regularPayment = main.payment + second.payment
		const remaining = mainRemaining + second.remaining
		rows.push({
			principal: main.principal + second.principal + extraPrincipal,
			interest: main.interest + second.interest,
			payment: regularPayment + extraPrincipal,
			regularPayment,
			extraPrincipal,
			fee,
			remaining
		})
		if (remaining === 0) break
	}
	return rows
}
