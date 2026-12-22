import type { RouteArgs } from '../utils/RouteDiscovery'
import type { H3Event } from 'h3'
import { todayIso } from '~/utils/display'
// Late payment interest rates: GET / POST /api/interest-rates, PUT / DELETE /api/interest-rates/{id}
// A rate applies to professional or individual clients
const TYPES = ['professional', 'individual']

export default class InterestRatesController extends Controller {
    // Rates valid today first, then by type and most recent
    async getAll(event: H3Event) {
        const today = todayIso()
        const rates = await this.fetchAll(`
            SELECT id, rate, type, valid_from, valid_until, created_at
            FROM dc_interest_rates
            ORDER BY CASE WHEN valid_from <= ? AND valid_until >= ? THEN 0 ELSE 1 END, type ASC, valid_from DESC`,
            [today, today])
        return ResponseHelper.success(event, { rates })
    }

    // What is wrong with a rate (key of a text), null when it can be saved: one rate at most per type of client and per day
    private async problemOf(body: Record<string, any>, id = '') {
        if (RequestHelper.missing(body, ['rate', 'valid_from', 'valid_until']).length) return 'rateMissing'
        if (!TYPES.includes(body.type)) return 'rateMissing'
        if (!(Number(body.rate) > 0 && Number(body.rate) < 1)) return 'rateWrong'
        const [from, until] = [body.valid_from, body.valid_until].map(day => String(day).slice(0, 10)) as [string, string]
        if (![from, until].every(day => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day))) || from > until) return 'rateDatesWrong'
        const same = await this.fetchAll('SELECT id FROM dc_interest_rates WHERE type = ? AND id <> ? AND valid_from <= ? AND valid_until >= ?', [body.type, id, until, from])
        return same.length ? 'rateOverlap' : null
    }

    async create(event: H3Event) {
        const body = await this.body(event)
        const problem = await this.problemOf(body)
        if (problem) return ResponseHelper.validationError(event, problem)

        const id = DatabaseHelper.newId()
        await this.insert('INSERT INTO dc_interest_rates (id, rate, type, valid_from, valid_until) VALUES (?, ?, ?, ?, ?)',
            [id, body.rate, body.type, body.valid_from, body.valid_until])
        return ResponseHelper.success(event, { id }, 201)
    }

    async update(event: H3Event, args: RouteArgs) {
        const body = await this.body(event)
        const problem = await this.problemOf(body, args.id)
        if (problem) return ResponseHelper.validationError(event, problem)

        const changed = await this.execute('UPDATE dc_interest_rates SET rate = ?, type = ?, valid_from = ?, valid_until = ? WHERE id = ?',
            [body.rate, body.type, body.valid_from, body.valid_until, args.id])
        return this.changed(event, changed, args.id, 'Interest rate not found')
    }

    async delete(event: H3Event, args: RouteArgs) {
        const changed = await this.execute('DELETE FROM dc_interest_rates WHERE id = ?', [args.id])
        return this.changed(event, changed, args.id, 'Interest rate not found')
    }
}
