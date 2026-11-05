export function parseDecimal(text) {
	const trimmed = text
		.trim()
		.replace(/\s+/g, '')
		.replace(/,/g, '')
		.replace(/，/g, '')
		.replace(/%/g, '')
		.replace(/％/g, '')
	if (!/^-?(?:\d+\.?\d*|\d*\.\d+)$/.test(trimmed)) return null
	const value = Number(trimmed)
	return Number.isFinite(value) ? value : null
}

export function wanToYuan(wan) {
	if (!Number.isFinite(wan)) return Number.NaN
	return Math.round(wan * 10000)
}

export function formatMoney(yuan) {
	if (!Number.isFinite(yuan)) return '—'
	const sign = yuan < 0 ? '-' : ''
	const abs = Math.abs(yuan)
	if (abs < 10000) {
		return `${sign}${Math.round(abs).toLocaleString('zh-CN')} 元`
	}
	const wan = abs / 10000
	const text = wan.toLocaleString('zh-CN', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})
	return `${sign}${text} 万`
}

export function formatSignedMoney(yuan) {
	if (!Number.isFinite(yuan)) return '—'
	if (yuan > 0.5) return `+${formatMoney(yuan)}`
	return formatMoney(yuan)
}

export function formatPercent(rate, digits = 1) {
	if (!Number.isFinite(rate)) return '—'
	const text = (rate * 100).toLocaleString('zh-CN', {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	})
	return `${text}%`
}

export function formatSignedPercent(rate, digits = 1) {
	if (!Number.isFinite(rate)) return '—'
	if (rate > 0.0000001) return `+${formatPercent(rate, digits)}`
	if (rate < -0.0000001) return `-${formatPercent(Math.abs(rate), digits)}`
	return formatPercent(0, digits)
}

export function formatNumber(value, digits = 1) {
	if (!Number.isFinite(value)) return '—'
	return value.toLocaleString('zh-CN', {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	})
}
