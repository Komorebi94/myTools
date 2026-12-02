<template>
	<fieldset class="parameter-choice">
		<legend>{{ legend }}</legend>
		<div class="parameter-switch">
			<label
				v-for="option in options"
				:key="option.value"
				:class="{ 'is-selected': modelValue === option.value }"
			>
				<input
					class="sr-only"
					type="radio"
					:name="name"
					:value="option.value"
					:checked="modelValue === option.value"
					:aria-describedby="name + '-hint'"
					@change="emit('update:modelValue', option.value)"
				/>
				{{ option.label }}
			</label>
		</div>
		<p :id="name + '-hint'" class="parameter-hint">{{ selectedHint }}</p>
	</fieldset>
</template>

<script setup>
	import { computed } from 'vue'

	const props = defineProps({
		name: { type: String, required: true },
		legend: { type: String, required: true },
		modelValue: { type: String, required: true },
		options: { type: Array, required: true }
	})

	const emit = defineEmits(['update:modelValue'])
	const selectedHint = computed(
		() => props.options.find((option) => option.value === props.modelValue)?.hint
	)
</script>
