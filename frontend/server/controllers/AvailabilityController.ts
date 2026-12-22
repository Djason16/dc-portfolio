import type { H3Event } from 'h3'
import { isDay, isOverrideOn } from '~/utils/availability'
import { todayIso } from '~/utils/display'

/*
 * Manual availability status (one row in dc_availability_override), shown instead of the schedule until the end of its last day:
 *   GET /api/availability          public
 *   PUT /api/availability/toggle   { enabled, status: 'available' | 'busy' | 'unavailable', untilDate: 'YYYY-MM-DD' }
 */
const STATUSES = ['available', 'busy', 'unavailable']

export default class AvailabilityController extends Controller {
    static publicActions = ['getAll']

    static routes = { toggle: ['PUT', '/toggle'] }

    async getAll(event: H3Event) {
        const row = await this.fetchOne('SELECT * FROM dc_availability_override LIMIT 1')
        const override = row
            // Over since its last day: sent as off
            ? { id: row.id, enabled: isOverrideOn({ enabled: row.enabled, untilDate: row.until_date }, todayIso()), status: row.status, untilDate: row.until_date, updatedAt: row.updated_at }
            : { id: null, enabled: false, status: null, untilDate: null, updatedAt: null }
        return ResponseHelper.success(event, { override })
    }

    // PUT /api/availability/toggle: turns the manual status on (available, busy, unavailable) or off
    async toggle(event: H3Event) {
        const { enabled, status, untilDate } = await this.body(event)
        if (enabled && !STATUSES.includes(status))
            return ResponseHelper.validationError(event, 'Status must be available, busy, or unavailable')
        // Always a last day: a status forgotten no longer closes the bookings for good
        if (enabled && (!isDay(untilDate) || untilDate < todayIso())) return ResponseHelper.validationError(event, 'overrideUntilInvalid')
        const until = enabled ? untilDate : null

        const row = await this.fetchOne('SELECT * FROM dc_availability_override LIMIT 1')
        const finalStatus = STATUSES.includes(status) ? status : (row?.status || 'unavailable')
        const id = row?.id || DatabaseHelper.newId()

        if (row)
            await this.execute('UPDATE dc_availability_override SET enabled = ?, status = ?, until_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [Boolean(enabled), finalStatus, until, id])
        else
            await this.insert('INSERT INTO dc_availability_override (id, enabled, status, until_date) VALUES (?, ?, ?, ?)', [id, Boolean(enabled), finalStatus, until])

        return ResponseHelper.success(event, {
            override: { id, enabled: Boolean(enabled), status: finalStatus, untilDate: until },
            message: enabled ? 'Availability override activated' : 'Availability override deactivated',
        })
    }
}
