<template>
    <!-- Liability article of the contract: responsibilities and their limits -->
    <section class="section">
        <h3 class="section-title text-large text-bold">{{ n }}. {{ t('liability') }}</h3>
        <p class="section-text text-small">{{ t('liabilityText') }}</p>
    </section>
</template>

<script setup lang="ts">
import { useLang } from '@/composables/useLang'

const { getTranslation: t } = useLang()
// Its number in the contract (ContractContainer: the articles shown, in order)
defineProps({ n: { type: Number, required: true } })
</script>
