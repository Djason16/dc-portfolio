import { dayKeyOf, longDay } from './booking'

// Time "HH:MM" of a date
const clock = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

// Real calendar day written YYYY-MM-DD
export const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)

// The manual status is on until the end of its last day, then leaves by itself (no last day: set before it existed, on until turned off)
export const isOverrideOn = (override: Record<string, any> | null | undefined, today: string) =>
    Boolean(override?.enabled) && (!override?.untilDate || override.untilDate >= today)

/*
 * One rule for the home page, the agenda email and the bookings: a closing wins, then the manual status of the admin,
 * then the weekly schedule (in the time zone of the agenda).
 * Gives the status ('available', 'busy' or 'unavailable') and where it comes from ('closing', 'override' or 'schedule').
 */
export const availabilityState = (periods: Record<string, any>[], override: Record<string, any> | null, settings: Record<string, any>) => {
    if (!settings?.timezone) return { status: 'unavailable', source: 'schedule' }
    const today = dayKeyOf(Date.now(), settings.timezone)
    if (isClosedOn(periods || [], today)) return { status: 'unavailable', source: 'closing' }
    if (isOverrideOn(override, today)) return { status: String(override!.status), source: 'override' }

    const now = new Date(new Date().toLocaleString('en-US', { timeZone: settings.timezone }))
    const slot = settings.schedule?.[now.getDay()]
    const time = clock(now)
    return { status: slot && time >= slot.start && time <= slot.end ? 'available' : 'unavailable', source: 'schedule' }
}

// Availability of the moment, shown on the home page
export const getAvailability = (...args: Parameters<typeof availabilityState>) => availabilityState(...args).status

// Days before a closing from which the home page tells it
const NOTICE_DAYS = 30

// 'YYYY-MM-DD' some days after another one
export const addDays = (day: string, count: number) => new Date(Date.parse(`${day}T12:00:00Z`) + count * 864e5).toISOString().slice(0, 10)

export const isClosedOn = (periods: Record<string, any>[], day: string) => periods.some(p => p.startDate <= day && p.endDate >= day)

// Closings going on or starting soon, the nearest first
export const nearClosings = (periods: Record<string, any>[], today: string) => periods
    .filter(p => p.endDate >= today && p.startDate <= addDays(today, NOTICE_DAYS))
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))

// 'jeudi 24 décembre', 'vendredi 1er janvier'
export const dayText = (day: string, locale: string) => locale === 'en' ? longDay(day, locale) : longDay(day, locale).replace(' 1 ', ' 1er ')

// Sentence of a closing: the key of its text and its dates (the month said once when both days share it)
export const closingText = ({ startDate, endDate }: Record<string, any>, today: string, locale: string): { key: string, values: Record<string, string> } => {
    const end = dayText(endDate, locale)
    if (startDate <= today) return endDate === today ? { key: 'closingToday', values: {} } : { key: 'closingUntil', values: { end } }
    if (startDate === endDate) return { key: 'closingDay', values: { day: end } }
    const start = dayText(startDate, locale)
    const sameMonth = startDate.slice(0, 7) === endDate.slice(0, 7)
    return { key: 'closingRange', values: { start: sameMonth ? start.split(' ').slice(0, 2).join(' ') : start, end } }
}
