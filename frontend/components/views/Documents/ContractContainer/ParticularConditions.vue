<template>
    <!-- Particular conditions of this contract (options.clauses, utils/contractClauses.ts): before the signatures, they prevail
         over the other articles and the terms; each one under its own title, its line breaks kept -->
    <section class="section">
        <h3 class="section-title text-large text-bold">{{ n }}. {{ t('particularConditions') }}</h3>
        <p class="section-text text-small">{{ t('particularConditionsIntro') }}</p>
        <!-- A [part to fill in] left is marked in red on the screen (never on the PDF: utils/pdf.ts) -->
        <template v-for="(clause, i) in clauses" :key="i">
            <h4 v-if="clause.title" class="section-subtitle text-small text-bold">{{ n }}.{{ i + 1 }}. <template
                v-for="(part, k) in textParts(clause.title)" :key="k"><mark v-if="part.gap" class="clause-gap">{{ part.text }}</mark><template
                v-else>{{ part.text }}</template></template></h4>
            <p v-if="clause.text" class="section-text section-text--lines text-small"><template
                v-for="(part, k) in textParts(clause.text)" :key="k"><mark v-if="part.gap" class="clause-gap">{{ part.text }}</mark><template
                v-else>{{ part.text }}</template></template></p>
        </template>
    </section>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { textParts, type ContractClause } from '@/utils/contractClauses'
import { useLang } from '@/composables/useLang'

const { getTranslation: t } = useLang()
defineProps({
    // Its number in the contract (ContractContainer: the articles shown, in order)
    n: { type: Number, required: true },
    clauses: { type: Array as PropType<ContractClause[]>, default: () => [] },
})
</script>

