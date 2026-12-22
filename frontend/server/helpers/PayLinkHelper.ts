import { todayIso } from '~/utils/display'
import { randomBytes } from 'node:crypto'
import { addMonths, documentTotals, PAY_LINK_MONTHS, payLinkUntil, paymentState, planSteps, round2, type PlanStep } from '~/utils/billing'
import { agreedNext, agreedScheduleOf } from '~/utils/agreedSchedule'
import { DatabaseHelper } from '../utils/DatabaseHelper'
import { DocumentMailHelper } from './DocumentMailHelper'
import { DocumentsHelper, type Document } from './DocumentsHelper'

/*
 * Payment links of the quotes and invoices: the client pays on the Pay me page (/pay-me/?doc=<token>), by card (Stripe).
 * The amount always comes from the document, never from the browser.
 *   await PayLinkHelper.link(id)          the secret of a finalized document (made once), for the admin and the emails: the link
 *                                         then works at least 12 months from today (pay_until), so a late payment still goes through
 *   await PayLinkHelper.file(token)       the whole document of a link, to draw its PDF on the Pay me page
 *   await PayLinkHelper.summary(token)    what the page shows: number, client, the steps of a quote, what is left to pay
 *   await PayLinkHelper.expired(token)    true when the link of a payable document is too old (utils/billing.ts payLinkUntil)
 * A link works 12 months after the last date of its document, or 12 months after it was last given: past that, file and summary
 * give null (the page says to ask for a new one). A payment started before (Stripe return, webhook, automatic debit) is still saved.
 *   await PayLinkHelper.record(payment)   a paid Stripe session (or an automatic charge) saved once:
 *       an invoice  -> a payment on it
 *       a quote     -> the invoice of its next step (deposit, installment or the whole: the one already made or a new one), numbered,
 *                      with the payment; the quote accepted (the invoice cannot be made: the payment stays on the quote)
 *     Then the invoice to the client, its PDF drawn by the server, and an email to the owner (DocumentMailHelper.paidOnline).
 *     A first payment with the automatic debit chosen also keeps the card of the client (options.autopay of the quote): AutopayHelper
 *     then charges the next steps on their dates.
 */
const PAYABLE = ['final', 'accepted']

// A paid Stripe session or automatic charge: amount_total in cents, metadata of the link
export type StripePayment = { id: string, payment_status?: string | null, amount_total?: number | null, metadata?: Record<string, string> | null }
// The card kept for the automatic debit
export type SavedCard = { customer: unknown, paymentMethod: string, card: string, email: string }
// Payments being saved: the return of the client and the webhook of Stripe can bring the same one at the same time
const saving = new Map<string, Promise<unknown>>()

// Every step of a quote with its state: paid (its invoice settled), and the next one to pay (the invoice already made, if any)
// The next step to pay: the step, its invoice when it is already made, and what is left to pay
export type NextStep = { step: PlanStep, invoice: Document | null, amount: number }

export const stepsOf = async (quote: Document) => {
    const steps = planSteps(quote.paymentPlan, documentTotals(quote).totalTTC, quote.issueDate)
    const invoices = (await DocumentsHelper.all()).filter(d => d.quoteId === quote.id && d.type === 'invoice' && d.status !== 'cancelled')
    let next: NextStep | null = null as NextStep | null
    const list = steps.map(step => {
        const invoice = invoices.find(d => d.stepKey === step.key) || null
        const remaining = invoice ? paymentState(invoice, invoice.netToPay).remaining : round2(step.amount)
        const paid = Boolean(invoice) && remaining === 0
        if (!paid && !next) next = { step, invoice, amount: remaining }
        return { key: step.key, kind: step.kind, label: step.label, amount: round2(step.amount), dueDate: step.dueDate || '', paid }
    })
    return { list, next }
}

// Next step of a quote to pay: the first one without an invoice, or whose invoice is not fully paid
export const nextStep = async (quote: Document) => (await stepsOf(quote)).next

// The document of a payment link (48 hexadecimal letters) while it can be paid, else null
const documentOf = async (token: string) => {
    if (!/^[a-f0-9]{48}$/.test(String(token || ''))) return null
    const row = await DatabaseHelper.fetchOne('SELECT id FROM dc_documents WHERE pay_token = ?', [token])
    const doc = row && await DocumentsHelper.one(row.id)
    return doc && PAYABLE.includes(doc.status) ? doc : null
}
const isExpired = (doc: Document) => payLinkUntil(doc) < todayIso()
// The same while the link works; anyDate: also past its last day (a payment already made through it is saved all the same)
const payableOf = async (token: string, { anyDate = false } = {}) => {
    const doc = await documentOf(token)
    return doc && (anyDate || !isExpired(doc)) ? doc : null
}

const clientName = (doc: Document): string => doc.client?.name || [doc.client?.firstname, doc.client?.lastname].filter(Boolean).join(' ') || ''

// What the page may show of the automatic debit (never the ids of Stripe)
const autopayShown = (autopay: { active?: boolean, card?: string, error?: string } | undefined) => autopay ? { active: Boolean(autopay.active), card: autopay.card || '', error: autopay.error || '' } : null

export const PayLinkHelper = {
    /**
     * The secret of the payment link of a finalized quote or invoice (the same one every time), and its last day.
     * Given again (admin copy, an email), it works PAY_LINK_MONTHS months from today when that is later.
     */
    async link(id: string) {
        const doc = await DocumentsHelper.one(id)
        if (!doc || !['quote', 'invoice'].includes(doc.type)) return { error: 'Document not found', status: 404 }
        if (!PAYABLE.includes(doc.status)) return { error: 'Finalize the document first', status: 409 }
        const row = await DatabaseHelper.fetchOne('SELECT pay_token FROM dc_documents WHERE id = ?', [id])
        const token: string = row?.pay_token || randomBytes(24).toString('hex')
        const until = [payLinkUntil(doc), addMonths(todayIso(), PAY_LINK_MONTHS)].sort()[1]!
        await DatabaseHelper.execute('UPDATE dc_documents SET pay_token = ?, pay_until = ? WHERE id = ?', [token, until, id])
        return { token, until }
    },

    /** True when the link is the one of a payable document, but past its last day */
    async expired(token: string) {
        const doc = await documentOf(token)
        return Boolean(doc && isExpired(doc))
    },

    /**
     * The whole document of a link, to draw its PDF in the browser of the client (the same file as in the admin):
     * the card kept for the automatic debit is not given, the bank details printed on it are
     */
    async file(token: string) {
        const doc = await payableOf(token)
        if (!doc) return null
        const { autopay, ...options } = doc.options || {}
        const { bankIban, bankBic } = useLiveConfig()
        return { document: { ...doc, options }, bank: { iban: bankIban || null, bic: bankBic || null } }
    },

    /** The document of a link and what is left to pay; null when the link is unknown or the document cannot be paid. */
    async summary(token: string, options: { anyDate?: boolean } = {}) {
        const doc = await payableOf(token, options)
        if (!doc) return null

        const base = { type: doc.type, kind: doc.kind, number: doc.number, title: doc.title, client: clientName(doc), email: doc.client?.email || '', currency: doc.currency || 'EUR', total: doc.netToPay, documentId: doc.id }
        // An invoice with a schedule agreed since: the next installment only (utils/agreedSchedule.ts)
        const owed = (invoice: Document) => { const { paid, remaining } = paymentState(invoice, invoice.netToPay); return agreedNext(invoice, paid)?.amount ?? remaining }
        if (doc.type === 'invoice') {
            // A schedule agreed since: every installment shown (paid, now, later), the one of now to pay, what is left in all
            // (one installment only, a new due date: shown as a plain invoice)
            const { paid, remaining } = paymentState(doc, doc.netToPay)
            const schedule = agreedScheduleOf(doc), next = agreedNext(doc, paid)
            if (schedule && next && schedule.steps.length > 1) {
                const count = schedule.steps.length
                const steps = schedule.steps.map((s, i) => ({ key: `agreed-${i + 1}`, kind: 'installment', label: `${i + 1}/${count}`, amount: round2(s.amount), dueDate: s.date, paid: i + 1 < next.index }))
                return { ...base, amount: next.amount, remaining, step: `agreed-${next.index}`, stepKind: 'installment', steps, canAutopay: false, autopay: null }
            }
            return { ...base, amount: remaining, step: null, stepKind: null, steps: [], canAutopay: false, autopay: null }
        }

        const { list, next } = await stepsOf(doc)
        // The automatic debit can be chosen while at least one dated step comes after the one paid now
        const later = next ? list.filter(s => !s.paid && s.key !== next.step.key && s.dueDate).length : 0
        return {
            ...base, amount: next ? (next.invoice ? owed(next.invoice) : next.amount) : 0, step: next?.step.key || null, stepKind: next?.step.kind || null,
            steps: list, canAutopay: later > 0, autopay: autopayShown(doc.options?.autopay),
        }
    },

    /** Saves the automatic debit of a quote (or turns it off): { customer, paymentMethod, card, email, active, error } */
    async saveAutopay(quoteId: string, changes: Record<string, unknown>) {
        const doc = await DocumentsHelper.one(quoteId)
        if (!doc) return
        const autopay = { ...(doc.options?.autopay || {}), ...changes }
        await DatabaseHelper.execute('UPDATE dc_documents SET options = ? WHERE id = ?', [JSON.stringify({ ...(doc.options || {}), autopay }), quoteId])
    },

    /**
     * Saves a paid Stripe session or automatic charge (once: a reference already saved is skipped).
     * payment: { id, payment_status: 'paid', amount_total (cents), metadata: { doc_token, step_key, autopay } }
     * card (optional): the card kept for the automatic debit, { customer, paymentMethod, card, email }
     */
    async record(payment: StripePayment, card: SavedCard | null = null): Promise<{ skipped?: boolean, error?: string, recorded?: boolean, invoiceId?: string }> {
        const id = payment?.id
        if (saving.has(id)) return saving.get(id)!.then(() => ({ skipped: true }))
        const job = this.recordOnce(payment, card).finally(() => saving.delete(id))
        saving.set(id, job)
        return job
    },

    async recordOnce(payment: StripePayment, card: SavedCard | null) {
        const token = payment?.metadata?.doc_token
        if (!token || payment.payment_status !== 'paid') return { skipped: true }
        const reference = `Stripe ${payment.id}`
        if (await DatabaseHelper.fetchOne('SELECT id FROM dc_payments WHERE note = ?', [reference])) return { skipped: true }

        // Paid through the link before its last day: saved even when it has expired since
        const info = await this.summary(token, { anyDate: true })
        if (!info) return { error: 'Unknown link' }
        const amount = round2((payment.amount_total || 0) / 100)
        let invoiceId = info.documentId

        // A quote: the invoice of the step paid (the one already made, or a new one), numbered at once; the quote is accepted.
        // If the invoice cannot be made, the payment is kept on the quote: the money is never lost (the admin finishes by hand)
        if (info.type === 'quote') {
            const step = payment.metadata?.step_key || info.step || ''
            const existing = (await DocumentsHelper.all()).find(d => d.quoteId === info.documentId && d.type === 'invoice' && d.stepKey === step && d.status !== 'cancelled')
            const made = existing ? { document: existing } : await DocumentsHelper.invoiceFromQuote(info.documentId, step)
            const finalized = made.error || !made.document ? made : made.document.status === 'draft' ? await DocumentsHelper.finalize(made.document.id) : made
            if (finalized.error || !finalized.document) console.error('Payment link: invoice not made, payment kept on the quote:', finalized.error, info.number)
            else invoiceId = finalized.document.id
            await DatabaseHelper.execute("UPDATE dc_documents SET status = 'accepted' WHERE id = ? AND status = 'final'", [info.documentId])
            if (card) await this.saveAutopay(info.documentId, { ...card, active: true, error: '', startedAt: new Date().toISOString() })
        }
        await DatabaseHelper.insert('INSERT INTO dc_payments (id, document_id, date, amount, method, note) VALUES (?, ?, ?, ?, ?, ?)',
            [DatabaseHelper.newId(), invoiceId, todayIso(), amount, 'stripe', reference])
        // The client and the owner told at once (not waited for: Stripe gets its answer); the invoice and its PDF follow from the admin
        DocumentMailHelper.paidOnline(invoiceId, { ...info, token }, amount)
        return { recorded: true, invoiceId }
    },
}
