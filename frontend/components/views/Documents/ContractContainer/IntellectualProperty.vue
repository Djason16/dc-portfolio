<template>
    <!-- Intellectual property article of the contract: rights and portfolio use -->
    <section class="section">
        <h3 class="section-title text-large text-bold">{{ n }}. {{ t('intellectualProperty') }}</h3>
        <p class="section-text text-small">{{ getIntellectualPropertyText(serviceType) }}</p>
        <p class="section-text text-small">{{ t(portfolioKey) }}</p>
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
    getIntellectualPropertyText: { type: Function as PropType<(type: string) => string>, required: true },
    // The portfolio sentence: portfolioRight, or portfolioRefused (option noPortfolio of the contract)
    portfolioKey: { type: String, default: 'portfolioRight' },
})
</script>
