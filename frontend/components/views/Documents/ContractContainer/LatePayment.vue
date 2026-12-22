<template>
    <!-- Late payment article of the contract: different rules for individuals and professionals -->
    <section class="section">
        <h3 class="section-title text-large text-bold">{{ n }}. {{ t('latePayment') }}</h3>

        <!-- Individual client: formal notice required, no fixed penalty fee -->
        <template v-if="!isPro">
            <p class="section-text text-small">{{ t('latePaymentIntro_individual', { rate: ratePercentage, legal }) }}</p>

            <div class="example-box text-small">
                <p class="info-label text-bold">{{ t('example') }}:</p>
                <p
                    v-html="t('latePaymentExample_individual', { subject, amount, days, divisor: divisorFormatted, interest, total })">
                </p>
            </div>
        </template>

        <!-- Professional client: penalties and fixed recovery fee apply automatically -->
        <template v-else>
            <p class="section-text text-small">{{ t('latePaymentIntro_pro') }}</p>

            <ul class="bullet-list text-small">
                <li>{{ t('latePaymentPenaltyPro', { penalty, rate: ratePercentage, legal }) }}</li>
                <li>{{ t('latePaymentInterest', { penalty, rate: ratePercentage }) }}</li>
            </ul>

            <div class="example-box text-small">
                <p class="info-label text-bold">{{ t('example') }}:</p>
                <p
                    v-html="t('latePaymentExample_pro', { subject, amount, days, penalty, divisor: divisorFormatted, interest, total })">
                </p>
            </div>
        </template>

        <p class="section-text text-small">{{ t('suspensionRight') }}</p>
    </section>
</template>

<script setup lang="ts">
import { useLang } from '@/composables/useLang'
import { computed } from 'vue'
import { isProfessionalType } from '@/utils/clientTypes'

const { getTranslation: t } = useLang()

const props = defineProps({
    // Its number in the contract (ContractContainer: the articles shown, in order)
    n: { type: Number, required: true },
    interestRate: { type: Number, default: null },
    clientType: { type: String, default: 'individual' },
    // Paid in monthly installments (Stripe subscription): the example is a late installment, otherwise a late payment
    isSubscription: { type: Boolean, default: false },
})

// True for company, freelance, association — false for individual
const isPro = computed(() => isProfessionalType(props.clientType))

// What is late in the example
const subject = computed(() => t(props.isSubscription ? 'latePaymentSubjectMonthly' : 'latePaymentSubjectSingle'))

// Example amounts
const amount = 55
const days = 15
const penalty = 40

// Yearly rate of the penalties: three times the legal rate, as in the terms, the quotes and the invoices
const yearlyRate = computed(() => (props.interestRate || 0) * 3)
const percent = (rate: number) => rate ? `${(rate * 100).toFixed(2)}%` : '—'
const divisor = computed(() => yearlyRate.value / 365)
const divisorFormatted = computed(() => divisor.value.toLocaleString('fr-FR', { minimumFractionDigits: 10, maximumFractionDigits: 10 }))
const ratePercentage = computed(() => percent(yearlyRate.value))
const legal = computed(() => percent(props.interestRate || 0))
const interest = computed(() => props.interestRate ? (amount * divisor.value * days).toFixed(2) : 0)

// Total differs: pro includes fixed penalty, individual does not
const total = computed(() => {
    if (!props.interestRate) return 0
    const base = isPro.value ? amount + penalty : amount
    return (base + parseFloat(String(interest.value))).toFixed(2)
})
</script>

<style scoped>
/* Example of late payment interest, highlighted */
.example-box {
    background-color: #2b1b1b;
    padding: 12px;
    margin-bottom: 16px
}
</style>
