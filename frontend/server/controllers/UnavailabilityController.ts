import type { RouteArgs } from '../utils/RouteDiscovery'
import type { H3Event } from 'h3'
import { isDay } from '~/utils/availability'
// Unavailability periods (holidays...): GET (public) / POST /api/unavailability, PUT / DELETE /api/unavailability/{id}
// Each change is copied to the Google listing when it is linked: google = 'off', 'synced' or 'failed' (GoogleBusinessHelper.ts)
// Database row -> JSON sent to the site (camelCase)
const toPeriod = ({ id, start_date, end_date, created_at, updated_at }: { id: string, start_date: string, end_date: string, created_at: string, updated_at: string }) =>
    ({ id, startDate: start_date, endDate: end_date, createdAt: created_at, updatedAt: updated_at })

// What is wrong with a period (key of a text of the admin), or an empty text
const periodError = (startDate: unknown, endDate: unknown) => {
    if (!isDay(startDate) || !isDay(endDate)) return 'unavailabilityDatesInvalid'
    return String(endDate) < String(startDate) ? 'unavailabilityEndBeforeStart' : ''
}

export default class UnavailabilityController extends Controller {
    // Public: the site reads the periods to show the availability of the moment
    static publicActions = ['getAll']

    async getAll(event: H3Event) {
        const rows = await this.fetchAll('SELECT * FROM dc_unavailability ORDER BY start_date DESC')
        return ResponseHelper.success(event, { periods: rows.map(toPeriod) })
    }

    async create(event: H3Event) {
        const { startDate, endDate } = await this.body(event)
        const error = periodError(startDate, endDate)
        if (error) return ResponseHelper.validationError(event, error)

        const id = DatabaseHelper.newId()
        await this.insert('INSERT INTO dc_unavailability (id, start_date, end_date) VALUES (?, ?, ?)', [id, startDate, endDate])
        return ResponseHelper.success(event, { id, message: 'Unavailability period created', google: await GoogleBusinessHelper.sync() }, 201)
    }

    async update(event: H3Event, args: RouteArgs) {
        const { startDate, endDate } = await this.body(event)
        const error = periodError(startDate, endDate)
        if (error) return ResponseHelper.validationError(event, error)

        const changed = await this.execute('UPDATE dc_unavailability SET start_date = ?, end_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [startDate, endDate, args.id])
        return this.saved(event, changed, args.id)
    }

    async delete(event: H3Event, args: RouteArgs) {
        const changed = await this.execute('DELETE FROM dc_unavailability WHERE id = ?', [args.id])
        return this.saved(event, changed, args.id)
    }

    async saved(event: H3Event, changed: number | boolean, id: string) {
        if (!changed) return ResponseHelper.notFound(event, 'Unavailability period not found')
        return ResponseHelper.success(event, { id, google: await GoogleBusinessHelper.sync() })
    }
}
