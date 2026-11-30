// Cents while computing (the same as utils/billing.ts round2, not imported: billing.ts imports this file)
const round2 = (value: unknown) => Math.round((Number(value) || 0) * 100) / 100

/*
 * Payment schedule agreed after an invoice was finalized (the invoice itself never changes: its amount and due date stay as
 * printed). Kept in options.agreedSchedule of the invoice by server/helpers/AgreedScheduleHelper.ts:
 *   { paidBefore, steps: [{ date: 'YYYY-MM-DD', amount }], agreedOn, mailedAt }   paidBefore: what was already paid when it was
 *   agreed; mailedAt: when it was last sent to the client
 * The reminders (ReminderHelper), the Pay me page (PayLinkHelper) and the state of the invoice (paymentState) follow it:
 *   agreedScheduleOf(doc)          the schedule, or null
 *   agreedNext(doc, paid)          the next installment not fully paid: { date, amount, index, count }, or null when all are paid
 */
export type AgreedStep = { date: string, amount: number }
export type AgreedSchedule = { paidBefore: number, steps: AgreedStep[], agreedOn?: string, mailedAt?: string }
export type AgreedNext = { date: string, amount: number, index: number, count: number }

export const agreedScheduleOf = (doc: { options?: Record<string, any> | null } | null | undefined): AgreedSchedule | null => {
    const schedule = doc?.options?.agreedSchedule
    return schedule && Array.isArray(schedule.steps) && schedule.steps.length ? schedule as AgreedSchedule : null
}

// The installments are paid in order: what was paid since the agreement covers the first ones, the rest of one is still due
export const agreedNext = (doc: { options?: Record<string, any> | null } | null | undefined, paid: number): AgreedNext | null => {
    const schedule = agreedScheduleOf(doc)
    if (!schedule) return null
    const since = round2(paid - (Number(schedule.paidBefore) || 0))
    let total = 0
    for (const [i, step] of schedule.steps.entries()) {
        const before = total
        total = round2(total + (Number(step.amount) || 0))
        if (total > since) return { date: step.date, amount: round2(total - Math.max(since, before)), index: i + 1, count: schedule.steps.length }
    }
    return null
}
