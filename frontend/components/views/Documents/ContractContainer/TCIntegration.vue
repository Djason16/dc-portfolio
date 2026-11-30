<template>
    <!-- Terms and conditions article of the contract: links to the policies of the site -->
    <section class="section">
        <h3 class="section-title text-large text-bold">{{ n }}. {{ t('tcIntegration') }}</h3>
        <p class="section-text text-small">{{ t('tcIntegrationIntro') }}</p>

        <ul class="bullet-list text-small">
            <li>{{ t('termsOfSale') }}</li>
            <li>{{ t('privacyPolicy') }}</li>
            <li>{{ t('contractRefundPolicy') }}</li>
        </ul>

        <p class="section-text text-small">
            {{ t('availableAt') }}: <a :href="websiteUrl" :title="websiteUrl">{{ websiteUrl }}</a>
        </p>
    </section>
</template>

<script setup lang="ts">
import { useLang } from '@/composables/useLang'

const { getTranslation: t } = useLang()

defineProps({
    // Its number in the contract (ContractContainer: the articles shown, in order)
    n: { type: Number, required: true },
    websiteUrl: String
})
</script>
