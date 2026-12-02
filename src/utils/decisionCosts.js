export const MAX_DECISION_EVENTS = 24

export function costDefaults() {
	return {
		saleFeeMode: 'total',
		nowBrokerPercent: 0,
		nowTaxPercent: 0,
		nowSaleFixed: 0,
		laterBrokerPercent: 0,
		laterTaxPercent: 0,
		laterSaleFixed: 0,
		laterSettlementFee: 0,
		rentBrokerFee: 0,
		ownerGrowthPercent: 0,
		events: []
	}
}

function inRange(value, min, max) {
	return Number.isFinite(value) && value >= min && value <= max
}

function validMonth(value) {
	return Number.isInteger(value) && inRange(value, 0, 480)
}

export function validateDecisionEvent(event) {
	if (!event || typeof event !== 'object' || Array.isArray(event)) return ['收支项目格式不正确']
	const errors = []
	if (!['hold', 'sell'].includes(event.side)) errors.push('请选择持有或卖房转租方案')
	if (!['income', 'expense'].includes(event.direction)) errors.push('请选择收入或支出')
	if (typeof event.label !== 'string' || !event.label.trim() || event.label.length > 80) {
		errors.push('项目名称须为 1 到 80 个字符')
	}
	if (!inRange(event.amount, 0, 100_000_000)) errors.push('收支金额须在 0 到 1 亿元之间')
	if (!validMonth(event.month)) errors.push('起始月须为 0 到 480 的整数')
	if (!['once', 'monthly', 'yearly'].includes(event.frequency)) errors.push('收支频率不正确')
	if (
		event.endMonth !== null &&
		(!validMonth(event.endMonth) || (validMonth(event.month) && event.endMonth < event.month))
	) {
		errors.push('结束月须为不早于起始月的整数，且不超过 480')
	}
	return errors
}

export function validateDecisionCosts(form, principal) {
	const errors = []
	const itemized = form.saleFeeMode === 'itemized'
	if (!itemized && form.saleFeeMode !== 'total') errors.push('请选择出售费用填法')
	function amount(value, min, max, message, active = true) {
		if (!Number.isFinite(value) || (active && (value < min || value > max)))
			errors.push(message)
	}
	for (const [side, label, total] of [
		['now', '现在', form.saleCostPercent],
		['later', '期末', form.laterSaleCostPercent]
	]) {
		amount(total, 0, 30, label + '卖房总费率须在 0% 到 30% 之间', !itemized)
		const broker = form[side + 'BrokerPercent']
		const tax = form[side + 'TaxPercent']
		amount(broker, 0, 100, label + '中介费率须在 0% 到 100% 之间', itemized)
		amount(tax, 0, 100, label + '税费率须在 0% 到 100% 之间', itemized)
		amount(
			form[side + 'SaleFixed'],
			0,
			100_000_000,
			label + '其他固定费用须在 0 到 1 亿元之间',
			itemized
		)
		if (itemized && inRange(broker, 0, 100) && inRange(tax, 0, 100) && broker + tax >= 100) {
			errors.push(label + '卖房中介费率和税费率之和须低于 100%')
		}
	}
	amount(
		form.laterSettlementFee,
		0,
		100_000_000,
		'期末提前结清费用须在 0 到 1 亿元之间',
		principal > 0
	)
	amount(form.rentBrokerFee, 0, 10_000_000, '租房中介费须在 0 到 1000 万元之间')
	amount(form.ownerGrowthPercent, -20, 30, '持有成本年涨跌须在 -20% 到 30% 之间')
	if (!Array.isArray(form.events) || form.events.length > MAX_DECISION_EVENTS) {
		errors.push('额外收支最多可填 ' + MAX_DECISION_EVENTS + ' 项')
	} else {
		for (const [index, event] of form.events.entries()) {
			for (const error of validateDecisionEvent(event))
				errors.push('第 ' + (index + 1) + ' 项额外收支：' + error)
		}
	}
	return errors
}

export function saleTerms(form, side) {
	if (form.saleFeeMode === 'total') {
		const percent = side === 'now' ? form.saleCostPercent : form.laterSaleCostPercent
		return { rate: percent / 100, fixed: 0, brokerRate: null, taxRate: null }
	}
	const broker = form[side + 'BrokerPercent']
	const tax = form[side + 'TaxPercent']
	return {
		rate: (broker + tax) / 100,
		fixed: form[side + 'SaleFixed'],
		brokerRate: broker / 100,
		taxRate: tax / 100
	}
}

export function saleCosts(price, terms) {
	return {
		total: price * terms.rate + terms.fixed,
		broker: terms.brokerRate === null ? null : price * terms.brokerRate,
		tax: terms.taxRate === null ? null : price * terms.taxRate,
		fixed: terms.brokerRate === null ? null : terms.fixed
	}
}

// 第 0 月为今天；其余月份在月末入账。截止月包括当月。
export function scheduleDecisionEvents(events, months) {
	const flows = { hold: Array(months + 1).fill(0), sell: Array(months + 1).fill(0) }
	for (const event of events) {
		const lastMonth = event.frequency === 'once' ? event.month : (event.endMonth ?? months)
		const step = event.frequency === 'yearly' ? 12 : 1
		const netExpense = event.direction === 'expense' ? event.amount : -event.amount
		for (let month = event.month; month <= Math.min(months, lastMonth); month += step) {
			flows[event.side][month] += netExpense
		}
	}
	return flows
}
