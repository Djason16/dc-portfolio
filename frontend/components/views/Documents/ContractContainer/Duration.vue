<template>
    <!-- Duration article of the contract, depending on the service -->
    <section class="section">
        <h3 class="section-title text-large text-bold">{{ n }}. {{ t('duration') }}</h3>
        <p class="section-text text-small">{{ getDurationText(serviceType) }}</p>
    </section>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { useLang } from '@/composables/useLang'

const { getTranslation: t } = useLang()
defineProps({
    // Its number in the contract (ContractContainer: the articles shown, in order)
    n: { type: Number, required: true },
    serviceType: { type: String, default: '' },
    getDurationText: { type: Function as PropType<(type: string) => string>, required: true },
})
</script>
