<template>
    <!-- New late payment interest rate: the half-year after the last one saved is proposed, for the chosen type of rate -->
    <FormModal :show="show" :title="t('rateAdd')" :message="translatedMessage" :loading="loading" :columns="2" @close="close" @submit="submit">
        <div class="form-group">
            <label for="rate-type">{{ t('rateType') }}</label>
            <select id="rate-type" v-model="form.type" required :title="t('rateType')" @change="proposeDates">
                <option value="professional">{{ t('professional') }}</option>
                <option value="individual">{{ t('individual') }}</option>
            </select>
        </div>
        <div class="form-group">
            <label for="rate-value">{{ t('ratePercent') }}</label>
            <input id="rate-value" v-model="form.percent" type="number" required min="0.01" max="99.99" step="0.01" inputmode="decimal"
                autocomplete="off" :title="t('ratePercent')" />
        </div>
        <div class="form-group">
            <label for="rate-from">{{ t('validFrom') }}</label>
            <input id="rate-from" v-model="form.valid_from" type="date" required :title="t('validFrom')" />
        </div>
        <div class="form-group">
            <label for="rate-until">{{ t('validUntil') }}</label>
            <input id="rate-until" v-model="form.valid_until" type="date" required :min="form.valid_from" :title="t('validUntil')" />
        </div>
        <p class="rate-form__help text-body-s">{{ t('rateHelp') }}</p>
    </FormModal>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import FormModal from '@/components/ui/Modal/FormModal.vue'
import { useInterestRates } from '@/composables/useInterestRates'
import { useLang } from '@/composables/useLang'
import { useMessage } from '@/composables/useMessage'
import { MESSAGE_DELAY, afterMessage } from '@/utils/feedback'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close', 'saved'])

const { getTranslation: t } = useLang()
const { creditorType, fetchInterestRates, createInterestRate, nextHalfYear } = useInterestRates()
const { translatedMessage, showMessage, clearMessage } = useMessage()
const loading = ref(false)
const form = reactive({ type: 'professional', percent: '' as number | string, valid_from: '', valid_until: '' })

const proposeDates = () => Object.assign(form, nextHalfYear(form.type))

watch(() => props.show, async open => {
    if (!open) return
    clearMessage()
    Object.assign(form, { type: creditorType.value, percent: '' })
    proposeDates()
    await fetchInterestRates()
    proposeDates()
}, { immediate: true })

const close = () => {
    loading.value = false
    clearMessage()
    emit('close')
}

const submit = async () => {
    clearMessage()
    loading.value = true
    try {
        const res = await createInterestRate({ type: form.type, rate: Number((Number(form.percent) / 100).toFixed(6)), valid_from: form.valid_from, valid_until: form.valid_until })
        if (!res.success) return showMessage('error', t(res.error || 'saveFailed'), 0)
        showMessage('success', t('saveSuccess'), MESSAGE_DELAY)
        await afterMessage()
        close()
        emit('saved')
    } finally { loading.value = false }
}
</script>

<style scoped>
.rate-form__help {
    grid-column: 1 / -1;
    margin: 0;
    color: var(--paper-muted);
}
</style>
