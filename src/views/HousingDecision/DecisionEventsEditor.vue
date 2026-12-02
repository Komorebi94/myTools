<template>
	<div ref="editor" class="event-editor">
		<p class="event-hint">
			可记录维修、保险、通勤差额、续租费或税收优惠等。已计入其他参数的收支请跳过。
		</p>
		<template v-if="draft === null">
			<ul v-if="events.length" class="event-list">
				<li v-for="(item, index) in events" :key="index">
					<button
						type="button"
						class="event-entry"
						:aria-label="'编辑收支：' + item.label"
						@click="edit(index)"
					>
						<span class="event-description">
							<strong>{{ item.label }}</strong>
							<small
								>{{ item.side === 'hold' ? '继续自住' : '卖房后租住' }} ·
								{{ timingText(item) }}</small
							>
							<small v-if="item.month > lastMonth" class="outside"
								>超出 {{ years }} 年比较期，本次未计入</small
							>
						</span>
						<span class="event-value">
							<strong
								>{{ item.direction === 'expense' ? '−' : '+'
								}}{{ formatMoney(item.amount) }}</strong
							>
							<small>编辑</small>
						</span>
					</button>
				</li>
			</ul>
			<button
				type="button"
				class="add-event"
				:disabled="events.length >= MAX_DECISION_EVENTS"
				@click="edit(-1)"
			>
				{{
					events.length >= MAX_DECISION_EVENTS
						? '已达 ' + MAX_DECISION_EVENTS + ' 笔上限'
						: '添加一笔收支'
				}}
			</button>
		</template>
		<fieldset v-else class="event-draft">
			<legend>{{ editingIndex < 0 ? '新增收支' : '编辑收支' }}</legend>
			<div class="event-fields">
				<label class="wide"
					>收支名称
					<input
						ref="nameInput"
						v-model="draft.label"
						maxlength="80"
						autocomplete="off"
					/>
				</label>
				<div>
					<label for="decision-event-side">适用方案</label>
					<select id="decision-event-side" v-model="draft.side">
						<option value="hold">继续自住</option>
						<option value="sell">卖房后租住</option>
					</select>
				</div>
				<div>
					<label for="decision-event-direction">收支类型</label>
					<select id="decision-event-direction" v-model="draft.direction">
						<option value="expense">支出</option>
						<option value="income">收入</option>
					</select>
				</div>
				<label
					>每次金额（元）
					<input
						v-model.number="draft.amount"
						type="number"
						inputmode="decimal"
						min="0"
						step="any"
					/>
				</label>
				<div>
					<label for="decision-event-frequency">发生频率</label>
					<select id="decision-event-frequency" v-model="draft.frequency">
						<option value="once">一次</option>
						<option value="monthly">每月</option>
						<option value="yearly">每年</option>
					</select>
				</div>
				<label
					>首次月份
					<input
						v-model.number="draft.month"
						type="number"
						inputmode="numeric"
						min="0"
						max="480"
						step="1"
						aria-describedby="decision-event-timing"
					/>
				</label>
				<label v-if="draft.frequency !== 'once'"
					>截止月份（选填）
					<input
						v-model.number="draft.endMonth"
						type="number"
						inputmode="numeric"
						:min="draft.month"
						max="480"
						step="1"
						aria-describedby="decision-event-timing"
					/>
				</label>
			</div>
			<p id="decision-event-timing" class="event-hint">
				第 0 个月是今天，第 1 个月是一个月后。{{
					draft.frequency === 'once' ? '' : '重复收支含截止月，留空算到比较期末。'
				}}
			</p>
			<p v-if="draft.month > lastMonth" class="outside">
				首次月份超出 {{ years }} 年比较期，这笔收支本次不计入。
			</p>
			<p
				v-else-if="draft.frequency !== 'once' && draft.endMonth > lastMonth"
				class="event-hint"
			>
				截止月份超出比较期，本次只算到第 {{ lastMonth }} 个月。
			</p>
			<ul v-if="errors.length" class="event-errors" role="alert">
				<li v-for="error in errors" :key="error">{{ error }}</li>
			</ul>
			<div class="event-actions">
				<button type="button" class="save" @click="save">保存收支</button>
				<button type="button" @click="close(editingIndex)">取消</button>
				<button v-if="editingIndex >= 0" type="button" class="remove" @click="remove">
					删除
				</button>
			</div>
		</fieldset>
	</div>
</template>

<script setup>
	import { computed, nextTick, ref } from 'vue'
	import { MAX_DECISION_EVENTS, validateDecisionEvent } from '@/utils/decisionCosts'
	import { formatMoney } from '@/utils/housingFormat'

	const props = defineProps({
		events: { type: Array, required: true },
		years: { type: Number, required: true }
	})
	const emit = defineEmits(['update:events'])
	const editor = ref(null)
	const nameInput = ref(null)
	const draft = ref(null)
	const editingIndex = ref(-1)
	const errors = ref([])
	const lastMonth = computed(() => props.years * 12)

	function timingText(item) {
		const start = item.month === 0 ? '今天' : '第 ' + item.month + ' 个月'
		if (item.frequency === 'once') return start + '一次'
		const end = item.endMonth === null ? '' : '，至第 ' + item.endMonth + ' 个月'
		return start + '起' + (item.frequency === 'monthly' ? '每月' : '每年') + end
	}

	async function edit(index) {
		editingIndex.value = index
		draft.value =
			index >= 0
				? { ...props.events[index] }
				: {
						side: 'hold',
						direction: 'expense',
						label: '',
						amount: '',
						month: 0,
						frequency: 'once',
						endMonth: null
					}
		errors.value = []
		await nextTick()
		nameInput.value?.focus()
	}

	function save() {
		const entry = { ...draft.value, label: draft.value.label.trim() }
		if (entry.frequency === 'once' || entry.endMonth === '') entry.endMonth = null
		errors.value = validateDecisionEvent(entry)
		if (errors.value.length) return
		const entries = [...props.events]
		const index = editingIndex.value < 0 ? entries.length : editingIndex.value
		entries[index] = entry
		emit('update:events', entries)
		close(index)
	}

	function remove() {
		emit(
			'update:events',
			props.events.filter((_, index) => index !== editingIndex.value)
		)
		close(editingIndex.value - 1)
	}

	async function close(index) {
		draft.value = null
		await nextTick()
		const entry = editor.value?.querySelectorAll('.event-entry')[index]
		const focusTarget = entry ?? editor.value?.querySelector('.add-event')
		focusTarget?.focus()
	}
</script>

<style scoped>
	.event-editor {
		min-width: 0;
		padding: 0 18px 18px;
	}
	.event-hint,
	.outside,
	.event-errors {
		margin: 0;
		color: var(--muted);
		font-size: 12px;
		line-height: 1.55;
	}
	.outside,
	.event-errors {
		color: #914326;
	}
	.event-list {
		margin: 10px 0 0;
		padding: 0;
		list-style: none;
	}
	.event-entry {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		min-height: 48px;
		gap: 8px;
		padding: 8px 0;
		border: 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
		background: none;
	}
	.event-description,
	.event-value {
		display: grid;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.event-value {
		text-align: right;
	}
	.event-entry strong {
		font-size: 14px;
		font-weight: 600;
	}
	.event-entry small {
		color: var(--muted);
		font-size: 12px;
	}
	.event-entry small.outside {
		color: #914326;
	}
	.event-draft {
		min-width: 0;
		margin: 12px 0 0;
		padding: 0;
		border: 0;
	}
	.event-draft legend {
		margin-bottom: 8px;
		font-size: 14px;
		font-weight: 650;
	}
	.event-fields {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 9px;
		margin-bottom: 8px;
	}
	.event-fields label {
		min-width: 0;
		color: var(--muted);
		font-size: 13px;
	}
	.event-fields .wide {
		grid-column: 1 / -1;
	}
	.event-fields input,
	.event-fields select {
		display: block;
		min-width: 0;
		width: 100%;
		min-height: 44px;
		margin-top: 4px;
		padding-inline: 8px;
		border: 1px solid var(--line);
		border-radius: 7px;
		background: #fbfcfa;
		color: var(--ink);
		font: inherit;
		font-size: 16px;
	}
	.event-errors {
		margin: 8px 0;
		padding-left: 16px;
	}
	.event-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 10px;
	}
	.event-actions button,
	.add-event {
		min-height: 44px;
		padding: 5px 11px;
		border: 1px solid var(--line);
		border-radius: 7px;
		background: white;
		color: var(--buy);
		font-size: 13px;
		font-weight: 600;
	}
	.add-event {
		width: 100%;
		margin-top: 10px;
	}
	.add-event:disabled {
		color: var(--muted);
		cursor: default;
	}
	.event-actions .save {
		border-color: var(--buy);
		background: var(--buy);
		color: white;
	}
	.event-actions .remove {
		margin-left: auto;
		color: #914326;
	}
</style>
