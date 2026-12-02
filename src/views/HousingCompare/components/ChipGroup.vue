<template>
	<div class="parameter-chips" role="group" :aria-label="label">
		<button
			v-for="option in options"
			:key="option"
			type="button"
			:aria-pressed="option === value"
			@click="emit('change', option)"
		>
			{{ format(option) }}
		</button>
	</div>
</template>

<script setup>
	defineProps({
		label: { type: String, required: true },
		value: { type: Number, required: true },
		options: { type: Array, required: true },
		format: { type: Function, required: true }
	})

	const emit = defineEmits(['change'])
</script>
