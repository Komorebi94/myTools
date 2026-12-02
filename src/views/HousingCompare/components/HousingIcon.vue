<template>
	<svg
		:width="size"
		:height="size"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.65"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
		focusable="false"
	>
		<path :d="paths[name]" />
	</svg>
</template>

<script setup>
	defineProps({
		name: { type: String, required: true },
		size: { type: [Number, String], default: 20 }
	})

	const paths = {
		phone: 'M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5Z M10.5 18.5h3',
		buildings:
			'M2 21h20 M4 21V10l5-3 5 3v11 M12 8.8V5l5-2 4 2v16 M7 13h1 m2 0h1 m-4 3h1 m2 0h1 M16 7.5h1 m-1 4h1 m-1 4h1 M8 21v-2h2v2',
		home: 'm2.5 10.5 9.5-8 9.5 8 M5 9v11.5h5v-7h4v7h5V9',
		key: 'M14.8 3a5.8 5.8 0 0 0-5.2 8.4L3 18v3h3l1.8-1.8v-2.3h2.3l2.5-2.5A5.8 5.8 0 1 0 14.8 3Z M16 7.8h.1',
		sliders:
			'M3 7h4 m5 0h9 M3 17h10 m5 0h3 M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
		'chevron-down': 'm6 9 6 6 6-6',
		'arrow-right': 'M4 12h15 m-6-6 6 6-6 6',
		chart: 'M3 3v17h18 M6 15l4-5 4 2 6-7',
		trend: 'm3 17 6-6 4 3 8-9 M15 5h6v6',
		calendar: 'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5',
		list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.1 M3 12h.1 M3 18h.1',
		layers: 'm3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
		info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z M12 11v5 M12 7.8h.01',
		book: 'M12 5.8C9.5 4 6 3.5 2.5 4.5v14c3.5-1 7-.5 9.5 1.4 2.5-1.9 6-2.4 9.5-1.4v-14c-3.5-1-7-.5-9.5 1.3Z M12 6v13.5',
		rotate: 'M3 4v5h5 M3.6 8.7a8.5 8.5 0 1 1 .3 7.4',
		scale: 'M12 3v17 M6 21h12 M4 7l16-2 M5 7l-3 7h6L5 7Zm14-2-3 7h6l-3-7Z',
		wallet: 'M20 9V6H5a2 2 0 0 1 0-4l12 1 M3 4v15a2 2 0 0 0 2 2h15V9H16a3 3 0 0 0 0 6h4 M16 12h.1'
	}
</script>
