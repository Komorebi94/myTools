<template>
	<fieldset class="choices">
		<legend>{{ legend }}</legend>
		<div class="choice-grid">
			<label
				v-for="option in options"
				:key="option.value"
				class="choice"
				:class="{ 'is-on': modelValue === option.value }"
			>
				<input
					type="radio"
					:name="name"
					:value="option.value"
					:checked="modelValue === option.value"
					@change="emit('update:modelValue', option.value)"
				/>
				<span>
					<span class="choice-label">{{ option.label }}</span>
					<span v-if="option.hint" class="choice-hint">{{ option.hint }}</span>
				</span>
			</label>
		</div>
	</fieldset>
</template>

<script setup>
	defineProps({
		name: { type: String, required: true },
		legend: { type: String, required: true },
		modelValue: { type: String, required: true },
		options: { type: Array, required: true }
	})

	const emit = defineEmits(['update:modelValue'])
</script>
