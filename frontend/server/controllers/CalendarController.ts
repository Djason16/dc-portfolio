import type { RouteArgs } from '../utils/RouteDiscovery'
import type { H3Event } from 'h3'
import { isClosedOn, isOverrideOn, nearClosings } from '~/utils/availability'
/*
 * Weekly schedule (one row in dc_calendar_settings):
 *   GET       /api/calendar               public (availability shown on the home page)
 *   PUT/PATCH /api/calendar/{id}          timezone and/or schedule, the missing one is kept; copied to the Google listing when it is
 *                                         linked: google = 'off', 'synced' or 'failed' (GoogleBusinessHelper.ts)
 *   GET       /api/calendar/agenda-preview   the email as it would leave now and its clients (?locale=fr|en)
 *   POST      /api/calendar/send-agenda   emails the schedule to the active clients
 */
// Agenda emails: sent 5 at a time, with a pause between two batches (milliseconds)
const BATCH_SIZE = 5
const BATCH_DELAY = 500

// Pause between two emails, so the SMTP server does not refuse them
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// 'YYYY-MM-DD' whatever the driver returns (string or Date)
const toDateStr = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10))

// Database row -> JSON sent to the site (camelCase); public, so no internal account id (user_id)
const toSettings = (row: Record<string, any>) => ({
    id: row.id,
    timezone: row.timezone,
    schedule: row.schedule ? JSON.parse(row.schedule) : {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
})

export default class CalendarController extends Controller {
    static publicActions = ['getAll']

    static routes = { agendaPreview: ['GET', '/agenda-preview'], sendAgenda: ['POST', '/send-agenda'] }

    async getAll(event: H3Event) {
        const row = await this.fetchOne('SELECT * FROM dc_calendar_settings LIMIT 1')
        return row ? ResponseHelper.success(event, { settings: toSettings(row) }) : ResponseHelper.notFound(event, 'calendarNotFound')
    }

    async update(event: H3Event, args: RouteArgs) {
        const row = await this.fetchOne('SELECT * FROM dc_calendar_settings WHERE id = ? LIMIT 1', [args.id])
        if (!row) return ResponseHelper.notFound(event, 'calendarNotFound')

        const body = await this.body(event)
        if (body.schedule !== undefined && (typeof body.schedule !== 'object' || body.schedule === null || Array.isArray(body.schedule)))
            return ResponseHelper.validationError(event, 'Schedule must be an object')

        const current = toSettings(row)
        const timezone = body.timezone !== undefined ? body.timezone : current.timezone
        const schedule = body.schedule !== undefined ? body.schedule : current.schedule

        await this.execute('UPDATE dc_calendar_settings SET timezone = ?, schedule = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [timezone, JSON.stringify(schedule), args.id])
        // The dates of the documents and the hour of the tasks follow the new zone at once
        TimeZoneHelper.set(timezone)

        return ResponseHelper.success(event, { settings: { id: args.id, timezone, schedule, updatedAt: new Date().toISOString() }, google: await GoogleBusinessHelper.sync() })
    }

    // The agenda email of the moment (null without a schedule): its subject and its HTML
    async agendaMail(locale: string) {
        const row = await this.fetchOne('SELECT timezone, schedule FROM dc_calendar_settings LIMIT 1')
        if (!row) return null

        const timezone = row.timezone
        const schedule = JSON.parse(row.schedule)
        const status = await this.availabilityStatus(timezone)
        const config = useLiveConfig()
        const settings = await SettingsHelper.all()
        const adminName = settings.name
        const en = locale === 'en'
        const subject = status.isCurrentlyUnavailable
            ? (en ? `${adminName} - Currently unavailable` : `${adminName} - Actuellement indisponible`)
            : (en ? `${adminName} - My availability` : `${adminName} - Mes disponibilités`)
        return { subject, html: MailTemplates.agenda({ timezone, schedule, ...status, adminName, locale, config, settings }) }
    }

    // Active clients with an email, companies excluded (individual, freelance, association only)
    agendaClients() {
        return this.fetchAll("SELECT id, email FROM dc_clients WHERE active = 1 AND email IS NOT NULL AND email != '' AND type != 'company'")
    }

    // GET /api/calendar/agenda-preview: the email as it would leave now, and the clients who would get it
    async agendaPreview(event: H3Event) {
        const mail = await this.agendaMail(getQuery(event).locale === 'en' ? 'en' : 'fr')
        if (!mail) return ResponseHelper.notFound(event, 'calendarNotFound')
        const clients = (await this.agendaClients()).map(client => client.email)
        return ResponseHelper.success(event, { subject: mail.subject, html: MailHelper.preview(mail.html), clients })
    }

    // POST /api/calendar/send-agenda: emails the schedule of the next 7 days (closings taken out) to the clients, in small batches
    async sendAgenda(event: H3Event) {
        const { locale = 'fr' } = await this.body(event)

        const mail = await this.agendaMail(locale)
        if (!mail) return ResponseHelper.notFound(event, 'calendarNotFound')
        const { subject, html } = mail

        const clients = await this.agendaClients()
        if (!clients.length) return ResponseHelper.success(event, { sent: 0, total: 0, message: 'noActiveClients' })

        const mailer = MailHelper.pool()
        const results = []
        for (let i = 0; i < clients.length; i += BATCH_SIZE) {
            const batch = clients.slice(i, i + BATCH_SIZE)
            results.push(...await Promise.all(batch.map(client =>
                mailer.send({ to: client.email, subject, html })
                    .then(() => ({ success: true, email: client.email }))
                    .catch(error => {
                        console.error(`[MAIL] Failed for ${client.email}:`, error)
                        return { success: false, email: client.email }
                    })
            )))
            if (i + BATCH_SIZE < clients.length) await wait(BATCH_DELAY)
        }
        await mailer.close()

        return ResponseHelper.success(event, {
            sent: results.filter(r => r.success).length,
            total: clients.length,
            failed: results.filter(r => !r.success).map(r => r.email),
        })
    }

    // Status sent in the agenda: a closing of today wins, then the manual override (the rule of utils/availability.ts).
    // The closings going on or starting soon always come with it, whatever the status of the moment
    async availabilityStatus(timezone: string) {
        const rows = await this.fetchAll("SELECT start_date, end_date FROM dc_unavailability WHERE end_date >= CURDATE() ORDER BY start_date ASC")
        const periods = rows.map(p => ({ startDate: toDateStr(p.start_date), endDate: toDateStr(p.end_date) }))
        const override = await this.fetchOne('SELECT enabled, status, until_date FROM dc_availability_override LIMIT 1')

        // "Today" in the configured timezone, not in UTC (01:00 in Paris can still be yesterday in UTC)
        const today = new Date().toLocaleDateString('en-CA', { timeZone: timezone })
        const unavailableByDates = isClosedOn(periods, today)

        const hasOverride = !unavailableByDates && isOverrideOn(override && { enabled: override.enabled, untilDate: override.until_date && toDateStr(override.until_date) }, today)
        const availabilityStatus = unavailableByDates ? 'unavailable' : (hasOverride ? override!.status : 'available')
        return {
            availabilityStatus,
            hasOverride,
            isCurrentlyUnavailable: availabilityStatus === 'unavailable',
            today,
            closings: nearClosings(periods, today),
        }
    }
}
