<!-- Model form quoted in a legal page (withdrawal): shown as a letter, one line per blank, ready to copy -->
<template>
    <div class="legal-model">
        <p v-for="(line, i) in lines" :key="i" class="legal-model__line text-body-l" :class="{ 'legal-model__line--blank': isBlank(line) }">{{ keepTogether(isBlank(line) ? line.replace(/\s*…$/, '') : line) }}</p>
        <HeroButton iconClass="fa-solid fa-copy" :label="t(state)" @click="copy" />
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { onBeforeUnmount, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useLang } from '@/composables/useLang'
import { keepTogether } from '@/utils/display'

const props = defineProps({ lines: { type: Array as PropType<string[]>, required: true } })

const { getTranslation: t } = useLang()
const isBlank = (line: string) => line.endsWith('…')

// The answer is read on the button itself
const state = ref('legalCopy')
let timer: ReturnType<typeof setTimeout> | undefined
const copy = async () => {
    clearTimeout(timer)
    try {
        await navigator.clipboard.writeText(props.lines.join('\n'))
        state.value = 'legalCopied'
    } catch {
        state.value = 'legalCopyFailed'
    }
    timer = setTimeout(() => { state.value = 'legalCopy' }, 3000)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>
