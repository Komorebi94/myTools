<template>
	<div class="parameter-field" :class="{ 'is-compact': hideLabel }">
		<label v-if="!hideLabel" :for="id">{{ label }}</label>
		<div class="parameter-control">
			<input
				:id="id"
				:aria-label="hideLabel ? label : undefined"
				:aria-describedby="describedBy"
				:inputmode="signed ? 'text' : 'decimal'"
				autocomplete="off"
				enterkeyhint="done"
				spellcheck="false"
				:value="focused ? draft : modelValue"
				@input="onInput"
				@focus="onFocus"
				@blur="commit"
				@keydown.enter.prevent="$event.currentTarget.blur()"
			/>
			<span v-if="suffix" :id="id + '-unit'" class="parameter-unit">{{ suffix }}</span>
		</div>
		<p v-if="hint" :id="id + '-hint'" class="parameter-hint">{{ hint }}</p>
		<p v-if="error" :id="id + '-error'" class="parameter-error" role="alert">{{ error }}</p>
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
		hideLabel: { type: Boolean, default: false },
		signed: { type: Boolean, default: false }
	})
	const emit = defineEmits(['update:modelValue'])
	const draft = ref('')
	const focused = ref(false)
	const error = ref('')

	const describedBy = computed(() => {
		const ids = []
		if (props.suffix) ids.push(props.id + '-unit')
		if (props.hint) ids.push(props.id + '-hint')
		if (error.value) ids.push(props.id + '-error')
		return ids.join(' ') || undefined
	})

	watch(
		() => props.modelValue,
		() => {
			error.value = ''
		}
	)

	function onFocus() {
		draft.value = String(props.modelValue)
		focused.value = true
	}

	function onInput(event) {
		draft.value = event.target.value
		error.value = ''
	}

	function commit() {
		focused.value = false
		const parsed = parseDecimal(draft.value)
		if (parsed === null) {
			error.value = '请输入数字，已恢复原值。'
			return
		}
		error.value = ''
		emit('update:modelValue', parsed)
	}
</script>
