<template>
    <!-- Late payment interest rates: the status of the owner (which rate the documents use), add, inline edit (in percent) and delete -->
    <TableModal :show="show" :title="t('viewInterestRates')" max-width="1200px" min-width="50vw"
        v-model:search="search" :search-placeholder="t('searchInterestRates')" @close="close">
        <template #filters>
            <div class="form-group rates-creditor">
                <label for="rates-creditor">{{ t('rateCreditor') }}</label>
                <select id="rates-creditor" :value="creditorType" :disabled="saving" :title="t('rateCreditor')" aria-describedby="rates-creditor-hint" @change="saveCreditor">
                    <option value="professional">{{ t('professional') }}</option>
                    <option value="individual">{{ t('individual') }}</option>
                </select>
            </div>
        </template>
        <p id="rates-creditor-hint" class="rates-hint text-body-s">{{ t('rateCreditorHint') }}</p>
        <EditableTable :items="filteredInterestRates" :columns="columns"
            :actions-label="t('actions')" :delete-label="t('delete')"
            :empty-message="t('noInterestRatesFound')" @update="handleUpdate"
            @delete="deleteInterestRate" />
        <!-- New: the form opens, and this list comes back when it closes -->
        <template #actions>
            <HeroButton primary iconClass="fas fa-plus" :label="t('rateAdd')" @click="emit('open', 'rate')" />
        </template>
    </TableModal>
</template>

<script setup lang="ts">
import { useLang } from '@/composables/useLang'
import { computed, ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useInterestRates } from '@/composables/useInterestRates'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import { showConfirm, showResult } from '@/utils/dialog'
import { useSiteSettingsStore } from '@/stores/siteSettings'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close', 'open'])

const lang = useLang()
const { getTranslation: t } = lang
const { search, creditorType, fetchInterestRates, updateInterestRate, deleteInterestRate: removeInterestRate, filteredInterestRates, formatRate, formatDate, isActiveRate } = useInterestRates()

// Status of the owner, saved at once; the list goes back to the saved one when the server refuses
const siteSettings = useSiteSettingsStore()
const saving = ref(false)
const saveCreditor = async (event: Event) => {
    const field = event.target as HTMLSelectElement
    saving.value = true
    const res = await siteSettings.save({ creditorType: field.value })
    saving.value = false
    field.value = creditorType.value
    await showResult(res, t('saveSuccess'), t('saveFailed'))
}

// Table structure with formatters and editable definitions
const columns = computed(() => [
    {
        key: 'type', label: lang.getTranslation('type'), type: 'select',
        formatter: (r: Record<string, any>) => r.type === 'professional' ? (lang.getTranslation('professional')) : (lang.getTranslation('individual')),
        editValue: (r: Record<string, any>) => r.type,
        options: [
            { value: 'professional', label: lang.getTranslation('professional') },
            { value: 'individual', label: lang.getTranslation('individual') }
        ]
    },
    { key: 'rate', label: lang.getTranslation('rate'), mobile: 'plain', formatter: (r: Record<string, any>) => formatRate(r.rate), editValue: (r: Record<string, any>) => Number((r.rate * 100).toFixed(4)), inputType: 'number', step: '0.01', min: '0.01', max: '99.99', autocomplete: 'off' },
    { key: 'valid_from', label: lang.getTranslation('validFrom'), shortLabel: lang.getTranslation('rateFromShort'), formatter: (r: Record<string, any>) => formatDate(r.valid_from), editValue: (r: Record<string, any>) => r.valid_from, inputType: 'date', autocomplete: 'off' },
    { key: 'valid_until', label: lang.getTranslation('validUntil'), shortLabel: lang.getTranslation('rateUntilShort'), formatter: (r: Record<string, any>) => formatDate(r.valid_until), editValue: (r: Record<string, any>) => r.valid_until, inputType: 'date', autocomplete: 'off' },
    { key: 'status', label: lang.getTranslation('status'), mobile: 'tag', formatter: (r: Record<string, any>) => isActiveRate(r) ? lang.getTranslation('active') : lang.getTranslation('inactive'), disabled: true }
])

// Loads data when modal opens
watch(() => props.show, v => v && fetchInterestRates())

// Updates interest rate in backend
const handleUpdate = async ({ item, field, value }: { item: Record<string, any>, field: string, value: any }) => {
    // Typed in percent, saved as a fraction; kept on the row only once the server took it
    const change = { [field]: field === 'rate' ? Number((Number(value) / 100).toFixed(6)) : value }
    const res = await updateInterestRate({ ...item, ...change })
    if (res.success) Object.assign(item, change)
    await showResult(res, lang.getTranslation('saveSuccess'), lang.getTranslation(res.error || 'saveFailed'))
}

// Deletes interest rate with user confirmation
const deleteInterestRate = async (r: Record<string, any>) => {
    if (!(await showConfirm(lang.getTranslation('deleteInterestRateConfirm', { rate: formatRate(r.rate) }), { okLabel: lang.getTranslation('dialogDelete') }))) return
    const res = await removeInterestRate(r.id)
    await showResult(res, lang.getTranslation('deleteSuccess'), lang.getTranslation('deleteInterestRateFailed'))
}

// Close modal
const close = () => emit('close')
</script>

<style scoped>
.rates-creditor {
    width: 240px;
    max-width: 100%;
}

.rates-hint {
    margin: 0;
    color: var(--fg-muted);
}

@media (max-width: 600px) {
    .rates-creditor {
        width: 100%;
    }
}
</style>
