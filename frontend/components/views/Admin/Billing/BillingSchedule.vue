<!-- Payment terms agreed with the client after the invoice was finalized (utils/agreedSchedule.ts): a new due date (one
installment) or several installments. The invoice stays as printed; the reminders and the Pay me page follow them. Shown
while something is left to pay -->
<template>
    <section class="billing-actions__block billing-schedule">
        <p class="eyebrow">{{ t('billScheduleTitle') }}</p>
        <p class="billing-actions__note text-body-s">{{ t('billScheduleHint') }}</p>

        <ul v-if="schedule && !editing" class="billing-actions__payments">
            <li v-for="(s, i) in schedule.steps" :key="s.date">
                <span class="text-body-s">{{ savedSingle ? t('billScheduleNewDate') : t('billScheduleStep', { n: i + 1, count: schedule.steps.length }) }} · {{ longDate(s.date) }}</span>
                <strong class="text-body">{{ money(s.amount) }}</strong>
                <span v-if="!savedSingle" class="text-label">{{ next && next.index > i + 1 ? t('billSchedulePaid') : next?.index === i + 1 ? t('billScheduleNext') : '' }}</span>
            </li>
        </ul>

        <form v-if="editing" class="billing-actions__pay" @submit.prevent="save">
            <div v-for="(s, i) in steps" :key="i" class="row-group billing-schedule__row">
                <div class="form-group"><label :for="`schedule-date-${i}`">{{ single ? t('billScheduleNewDate') : t('billScheduleDate', { n: i + 1 }) }}</label><input :id="`schedule-date-${i}`" v-model="s.date" type="date" required /></div>
                <div class="form-group"><label :for="`schedule-amount-${i}`">{{ t('billScheduleAmount') }}</label><input :id="`schedule-amount-${i}`" v-model.number="s.amount" type="number" min="0.01" step="0.01" required /></div>
                <IconButton v-if="steps.length > 1" icon="trash" variant="danger" :label="t('billScheduleRemoveStep')" @click="steps.splice(i, 1)" />
            </div>
            <p class="text-body-s" :class="{ 'billing-schedule__wrong': sum !== remaining }">{{ t('billScheduleSum', { sum: money(sum), remaining: money(remaining) }) }}</p>
            <div class="billing-actions__buttons">
                <HeroButton type="submit" primary iconClass="fas fa-check" :label="t(single ? 'billScheduleSaveDate' : 'billScheduleSave')" :disabled="busy || sum !== remaining" />
                <HeroButton iconClass="fas fa-plus" :label="t('billScheduleAddStep')" :disabled="busy || steps.length >= 24" @click="addStep" />
                <HeroButton iconClass="fas fa-xmark" :label="t('billScheduleCancel')" :disabled="busy" @click="editing = false" />
            </div>
        </form>

        <p v-if="schedule?.mailedAt && !editing" class="billing-actions__note text-body-s">{{ t('billScheduleMailedAt', { date: longDate(String(schedule.mailedAt).slice(0, 10)) }) }}</p>
        <div v-if="!editing" class="billing-actions__buttons">
            <HeroButton v-if="schedule" :primary="!schedule.mailedAt" iconClass="fas fa-paper-plane" :label="t(schedule.mailedAt ? 'billScheduleMailAgain' : 'billScheduleMail')" :disabled="busy" @click="mail" />
            <template v-if="schedule">
                <HeroButton iconClass="fas fa-calendar-days" :label="t(savedSingle ? 'billScheduleEditDate' : 'billScheduleEdit')" :disabled="busy" @click="edit()" />
                <HeroButton iconClass="fas fa-trash" :label="t(savedSingle ? 'billScheduleRemoveDate' : 'billScheduleRemove')" :disabled="busy" @click="remove" />
            </template>
            <template v-else>
                <HeroButton iconClass="fas fa-calendar-check" :label="t('billSchedulePostpone')" :disabled="busy" @click="edit(1)" />
                <HeroButton iconClass="fas fa-calendar-days" :label="t('billScheduleCreate')" :disabled="busy" @click="edit(2)" />
            </template>
        </div>
    </section>
</template>

<script setup lang="ts">
import type { BillingDocument } from '@/utils/billing'
import type { PropType } from 'vue'
import { computed, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import IconButton from '@/components/ui/Button/IconButton.vue'
import { useLang } from '@/composables/useLang'
import { useBillingStore } from '@/stores/billing'
import { agreedNext, agreedScheduleOf, type AgreedStep } from '@/utils/agreedSchedule'
import { paymentState, round2 } from '@/utils/billing'
import { showConfirm, showFailure, showSuccess } from '@/utils/dialog'

const props = defineProps({
    doc: { type: Object as PropType<BillingDocument>, required: true },
    busy: Boolean,
})
const emit = defineEmits(['busy'])

const lang = useLang()
const t = lang.getTranslation
const billing = useBillingStore()
const locale = () => lang.current.value === 'fr' ? 'fr-FR' : 'en-GB'
const money = (value: unknown) => new Intl.NumberFormat(locale(), { style: 'currency', currency: props.doc.currency || 'EUR' }).format(Number(value) || 0)
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(), { dateStyle: 'long', timeZone: 'UTC' })

const state = computed(() => paymentState(props.doc, props.doc.netToPay))
const remaining = computed(() => state.value.remaining)
const schedule = computed(() => agreedScheduleOf(props.doc))
const next = computed(() => agreedNext(props.doc, state.value.paid))

// The installments being typed: their sum must be what is left to pay
const editing = ref(false)
const steps = ref<AgreedStep[]>([])
const sum = computed(() => round2(steps.value.reduce((total, s) => total + (Number(s.amount) || 0), 0)))
// One installment only = a new due date: its own words
const single = computed(() => steps.value.length === 1)
const savedSingle = computed(() => schedule.value?.steps.length === 1)
const monthLater = (iso: string) => {
    const d = new Date(`${iso}T12:00:00Z`)
    d.setUTCMonth(d.getUTCMonth() + 1)
    return d.toISOString().slice(0, 10)
}
// New: a later due date (all that is left) or what is left in 2 halves, a month apart from the due date;
// changed: the installments not paid yet
const edit = (count = 2) => {
    const kept = schedule.value?.steps.slice((next.value?.index || 1) - 1).map((s, i) => ({ date: s.date, amount: i === 0 && next.value ? next.value.amount : s.amount }))
    const first = props.doc.dueDate || new Date().toISOString().slice(0, 10)
    const half = round2(remaining.value / 2)
    steps.value = kept?.length ? kept
        : count === 1 ? [{ date: first, amount: remaining.value }]
        : [{ date: first, amount: half }, { date: monthLater(first), amount: round2(remaining.value - half) }]
    editing.value = true
}
const addStep = () => {
    const last = steps.value[steps.value.length - 1]
    steps.value.push({ date: monthLater(last?.date || new Date().toISOString().slice(0, 10)), amount: round2(remaining.value - sum.value) })
}

// The refusals of the server (AgreedScheduleHelper) with a text of their own
const ERRORS = ['scheduleNotFinal', 'scheduleInvalid', 'scheduleOrder', 'scheduleSum', 'scheduleAllPaid']
const send = async (list: AgreedStep[]) => {
    emit('busy', true)
    const res = await billing.saveSchedule(props.doc.id, list)
    emit('busy', false)
    if (!res.success) return showFailure(res.error && ERRORS.includes(res.error) ? t(`billSchedule_${res.error}`) : res.error || t('billError'))
    editing.value = false
    showSuccess(t('billSaved'))
    return res
}
// Saved: offered at once to the client by email (asked first); later, the button sends it again
const save = async () => {
    const res = await send(steps.value.map(s => ({ date: s.date, amount: round2(s.amount) })))
    if (res?.success && props.doc.client?.email) mail()
}
const mail = async () => {
    const email = props.doc.client?.email
    if (!email) return showFailure(t('billMailNoEmail'))
    if (!(await showConfirm(t(savedSingle.value ? 'billScheduleMailDateConfirm' : 'billScheduleMailConfirm', { email })))) return
    emit('busy', true)
    const res = await billing.mailSchedule(props.doc.id)
    emit('busy', false)
    if (!res.success) return showFailure(res.error && ERRORS.includes(res.error) ? t(`billSchedule_${res.error}`) : res.error === 'billMailNoEmail' ? t('billMailNoEmail') : res.error || t('billError'))
    showSuccess(t(savedSingle.value ? 'billScheduleMailDateSent' : 'billScheduleMailSent', { email: res.sentTo }))
}
const remove = async () => { if (await showConfirm(t(savedSingle.value ? 'billScheduleRemoveDateConfirm' : 'billScheduleRemoveConfirm'))) send([]) }
</script>
