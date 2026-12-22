import { todayIso } from '~/utils/display'
import { paymentState, round2 } from '~/utils/billing'
import { agreedNext, agreedScheduleOf } from '~/utils/agreedSchedule'
import { ReminderMails } from '../templates/ReminderMails'
import { DatabaseHelper } from '../utils/DatabaseHelper'
import { DocumentsHelper } from './DocumentsHelper'
import { MailHelper } from './MailHelper'
import { PayLinkHelper } from './PayLinkHelper'
import { SettingsHelper } from './SettingsHelper'

/*
 * Payment schedule agreed with the client after an invoice was finalized (utils/agreedSchedule.ts): the invoice stays as
 * printed, the reminders and the Pay me page follow the installments.
 *   await AgreedScheduleHelper.save(id, steps)     steps: [{ date, amount }], their sum = what is left to pay; [] removes it
 *   await AgreedScheduleHelper.mail(id)            the installments not paid yet to the client (the owner in copy), the date kept (mailedAt)
 */
const ISO = /^\d{4}-\d{2}-\d{2}$/

export const AgreedScheduleHelper = {
    async save(id: string, steps: unknown) {
        const doc = await DocumentsHelper.one(id)
        if (!doc || doc.type !== 'invoice') return { error: 'Document not found', status: 404 }
        if (doc.status !== 'final') return { error: 'scheduleNotFinal', status: 409 }
        const { paid, remaining } = paymentState(doc, doc.netToPay)
        const list = (Array.isArray(steps) ? steps : []).map((s: any) => ({ date: String(s?.date || ''), amount: round2(s?.amount) }))
        const options = { ...(doc.options || {}) }

        if (!list.length) delete options.agreedSchedule
        else {
            if (list.length > 24 || list.some(s => !ISO.test(s.date) || s.amount <= 0)) return { error: 'scheduleInvalid', status: 422 }
            if (list.some((s, i) => i > 0 && s.date <= list[i - 1]!.date)) return { error: 'scheduleOrder', status: 422 }
            if (round2(list.reduce((sum, s) => sum + s.amount, 0)) !== remaining) return { error: 'scheduleSum', status: 422 }
            options.agreedSchedule = { paidBefore: paid, steps: list, agreedOn: todayIso() }
        }
        await DatabaseHelper.execute('UPDATE dc_documents SET options = ? WHERE id = ?', [JSON.stringify(options), id])
        return { document: await DocumentsHelper.one(id) }
    },

    async mail(id: string) {
        const doc = await DocumentsHelper.one(id)
        const schedule = agreedScheduleOf(doc)
        if (!doc || !schedule) return { error: 'Document not found', status: 404 }
        const to = doc.client?.email
        if (!to) return { error: 'billMailNoEmail', status: 422 }
        const { paid, remaining } = paymentState(doc, doc.netToPay)
        const next = agreedNext(doc, paid)
        if (!next || remaining <= 0) return { error: 'scheduleAllPaid', status: 409 }
        // What is still due: the next installment (maybe partly paid), then the ones after it
        const steps = [{ date: next.date, amount: next.amount }, ...schedule.steps.slice(next.index)]
        const settings = await SettingsHelper.all()
        const token = (await PayLinkHelper.link(id).catch(() => null))?.token
        const link = token ? `${String(useLiveConfig().public.frontendDomain || '').replace(/\/$/, '')}/pay-me/?doc=${token}` : ''
        // No copy to the owner (asked on 2026-12-22): the document keeps the date it was sent
        await MailHelper.send({ to, replyTo: settings.email || undefined,
            ...ReminderMails.schedule({ number: doc.number, remaining, steps, link }, settings) })
        const fresh = await DocumentsHelper.one(id)
        const options = { ...(fresh?.options || {}), agreedSchedule: { ...schedule, mailedAt: new Date().toISOString() } }
        await DatabaseHelper.execute('UPDATE dc_documents SET options = ? WHERE id = ?', [JSON.stringify(options), id])
        return { document: await DocumentsHelper.one(id), sentTo: to }
    },
}
