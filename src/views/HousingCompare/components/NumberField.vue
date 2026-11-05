<template>
	<div class="field" :class="{ 'is-compact': hideLabel }">
		<label v-if="!hideLabel" :id="`${id}-label`" :for="id">{{ label }}</label>
		<div class="control">
			<input
				:id="id"
				:aria-label="hideLabel ? label : undefined"
				:aria-describedby="describedBy"
				:aria-invalid="error ? true : undefined"
				inputmode="decimal"
				autocomplete="off"
				spellcheck="false"
				:value="shown"
				@input="onInput"
				@focus="onFocus"
				@blur="onBlur"
				@keydown.enter.prevent="blurInput"
			/>
			<span v-if="suffix" class="suffix">{{ suffix }}</span>
		</div>
		<p v-if="hint" :id="`${id}-hint`" class="hint">{{ hint }}</p>
		<p v-if="error" :id="`${id}-error`" class="field-error" role="alert">{{ error }}</p>
	</div>
</template>

<script setup>
	import { computed, ref, watch } from 'vue'
	import { parseDecimal } from '@/utils/housingFormat'

	const props = defineProps({
		id: { type: String, required: true },
		label: { type: String, required: true },
		modelValue: { type: Number, required: true },
		suffix: { type: String, default: '' },
		hint: { type: String, default: '' },
		hideLabel: { type: Boolean, default: false }
	})

	const emit = defineEmits(['update:modelValue'])

	const text = ref(String(props.modelValue))
	const focused = ref(false)
	const error = ref('')

	const shown = computed(() => (focused.value ? text.value : String(props.modelValue)))
	const describedBy = computed(() => {
		const ids = []
		if (props.hint) ids.push(`${props.id}-hint`)
		if (error.value) ids.push(`${props.id}-error`)
		return ids.length > 0 ? ids.join(' ') : undefined
	})

	watch(
		() => props.modelValue,
		(value) => {
			if (!focused.value) text.value = String(value)
		}
	)

	function onInput(event) {
		text.value = event.target.value
		error.value = ''
	}

	function onFocus() {
		text.value = String(props.modelValue)
		focused.value = true
	}

	function onBlur() {
		focused.value = false
		commit()
	}

	function blurInput(event) {
		event.currentTarget.blur()
	}

	function commit() {
		const parsed = parseDecimal(text.value)
		if (parsed === null) {
			text.value = String(props.modelValue)
			error.value = '请输入数字'
			return
		}
		error.value = ''
		emit('update:modelValue', parsed)
	}
</script>
