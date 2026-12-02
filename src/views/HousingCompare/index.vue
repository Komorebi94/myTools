<template>
	<main v-if="showPreview" class="housing-device-preview">
		<div class="preview-toolbar">
			<span>手机预览 · 390 px</span>
			<RouterLink :to="route.path">返回自适应页面</RouterLink>
		</div>
		<iframe :src="calculatorUrl" :title="previewTitle" />
	</main>
	<RouterView v-else />
</template>

<script setup>
	import { computed } from 'vue'
	import { useMediaQuery } from '@vueuse/core'
	import { useRoute, useRouter } from 'vue-router'
	import { resolveRouteTitle } from '@/utils/pageTitle'

	const route = useRoute()
	const router = useRouter()
	const calculatorUrl = computed(() => router.resolve(route.path).href)
	const previewTitle = computed(() => resolveRouteTitle(route) + '手机预览')
	const roomForPreview = useMediaQuery('(min-width: 600px)')
	const showPreview = computed(() => route.query.preview === 'mobile' && roomForPreview.value)
</script>

<style scoped>
	.housing-device-preview {
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding: 12px;
		background: #e6ebe4;
		color: #254536;
		font:
			14px/1.5 system-ui,
			sans-serif;
	}
	.preview-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 390px;
	}
	.preview-toolbar a {
		padding-block: 6px;
		color: inherit;
	}
	iframe {
		box-sizing: content-box;
		flex: 0 1 844px;
		min-height: 0;
		width: 390px;
		background: #f5f6ef;
		border: 1px solid #c3d0c2;
		border-radius: 16px;
	}
</style>
