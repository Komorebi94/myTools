import { formatMoney, formatPercent } from './housingFormat'

export function breakEvenParagraphs(data) {
	const breakEven = data.breakEven
	if (!breakEven) {
		return ['卖出成本过高，期末房价怎么变都覆盖不了交易成本，算不出有意义的打平价。']
	}
	if (breakEven.buyerWinsAtZero) {
		return ['即使期末房价变成 0，买房净资产仍不低于租房。']
	}

	const purchase = data.input.purchasePrice
	const assumed = data.terminal.propertyValue
	const lines = []

	if (breakEven.changeRate > 0.0005) {
		lines.push(
			`相对买入价 ${formatMoney(purchase)}，期末房价要到 ${formatMoney(breakEven.propertyValue)} 才不亏，至少涨 ${formatPercent(breakEven.changeRate)}。再低就是租房更划算。`
		)
	} else if (breakEven.changeRate < -0.0005) {
		lines.push(
			`相对买入价 ${formatMoney(purchase)}，期末房价跌到 ${formatMoney(breakEven.propertyValue)} 仍不亏，最多跌 ${formatPercent(Math.abs(breakEven.changeRate))}。再低就是租房更划算。`
		)
	} else {
		lines.push(`期末房价维持在买入价 ${formatMoney(purchase)} 附近时，两边打平。`)
	}

	if (breakEven.annualGrowth !== null && data.input.years > 1) {
		lines.push(
			`折合每年${describeGrowth(breakEven.annualGrowth)}，连续 ${data.input.years} 年。`
		)
	}

	const gap = assumed - breakEven.propertyValue
	const assumption = `你假设房价${describeGrowth(data.input.priceGrowthAnnual)}，期末房价 ${formatMoney(assumed)}`
	if (gap > 1000) {
		lines.push(
			`${assumption}，比打平价高 ${formatMoney(gap)}。按这个假设，房价还能再跌 ${formatMoney(gap)}，买房仍不比租房差。`
		)
	} else if (gap < -1000) {
		lines.push(`${assumption}，比打平价低 ${formatMoney(-gap)}。按这个假设，买房还差这一截。`)
	} else {
		lines.push(`${assumption}，和打平价几乎重合。`)
	}

	return lines
}

export function verdictTitle(leader) {
	if (leader === 'buy') return '买房更划算'
	if (leader === 'rent') return '租房更划算'
	return '两边基本打平'
}

export function verdictDetail(data) {
	const exitText =
		data.input.exitMode === 'sell'
			? `住满 ${data.input.years} 年并卖出`
			: `住满 ${data.input.years} 年且继续持有`
	const leader = data.terminal.leader
	if (leader === 'tie') return `${exitText}，两边净资产相差不到 1 元。`
	if (leader === 'buy')
		return `${exitText}，买房净资产多 ${formatMoney(data.terminal.advantage)}。`
	return `${exitText}，租房净资产多 ${formatMoney(-data.terminal.advantage)}。`
}

function describeGrowth(rate) {
	if (Math.abs(rate) < 0.0000005) return '不涨不跌'
	if (rate > 0) return `上涨 ${formatPercent(rate, 2)}`
	return `下跌 ${formatPercent(Math.abs(rate), 2)}`
}
