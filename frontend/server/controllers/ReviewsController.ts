import type { RouteArgs } from '../utils/RouteDiscovery'
import type { H3Event } from 'h3'
/*
 * Client reviews of the home page (server/helpers/ReviewsHelper.ts): those of the Google listing and those added from the admin.
 *   GET    /api/reviews            public: { shown, minRating, google: { rating, total, url, writeUrl } | null, reviews }
 *   GET    /api/reviews/admin      { settings, google: { key, found, rating, total, error }, reviews } the ones added, hidden ones too
 *   PUT    /api/reviews/settings   JSON: any of shown, minRating (1 to 5), placeId with placeName ('': no listing)
 *   POST   /api/reviews/search     { query } -> { places } the Google listings of this name
 *   POST   /api/reviews            JSON: author, role, rating (0: no mark), review_date, text_fr, text_en
 *   PUT    /api/reviews/{id}       JSON: any of them, and shown
 *   DELETE /api/reviews/{id}
 */
const LENGTHS: Record<string, number> = { author: 120, role: 160, text_fr: 2000, text_en: 2000 }
const EDITABLE = ['author', 'role', 'rating', 'review_date', 'text_fr', 'text_en', 'shown']

const clean = (field: string, value: unknown) => {
    if (field === 'rating') return Math.min(5, Math.max(0, Math.round(Number(value) || 0)))
    if (field === 'shown') return value === true || value === 'true' || Number(value) === 1 ? 1 : 0
    return String(value ?? '').trim().slice(0, LENGTHS[field] ?? 10)
}
// The text of the admin that says what is wrong with a value, or ''
const problemOf = (field: string, value: string | number) => {
    if (field === 'author' && !value) return 'reviewAuthorRequired'
    if (field === 'text_fr' && !value) return 'reviewTextRequired'
    // A real day, today at the latest (one day more: the time zones)
    if (field === 'review_date') {
        const time = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? Date.parse(`${value}T00:00:00Z`) : NaN
        if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value || time > Date.now() + 24 * 60 * 60 * 1000) return 'reviewDateWrong'
    }
    return ''
}

export default class ReviewsController extends Controller {
    static publicActions = ['getAll']
    static routes = { admin: ['GET', '/admin'], saveSettings: ['PUT', '/settings'], search: ['POST', '/search'] }

    async getAll(event: H3Event) {
        return ResponseHelper.success(event, await ReviewsHelper.published())
    }

    async admin(event: H3Event) {
        const [settings, google, reviews] = await Promise.all([ReviewsHelper.settings(), ReviewsHelper.googleState(),
            this.fetchAll('SELECT id, author, role, rating, review_date, text_fr, text_en, shown FROM dc_reviews ORDER BY review_date DESC, created_at DESC')])
        return ResponseHelper.success(event, { settings, google, reviews: reviews.map(review => ({ ...review, review_date: String(review.review_date).slice(0, 10) })) })
    }

    async saveSettings(event: H3Event) {
        const body = (await this.body(event)) || {}
        const changes: Parameters<typeof ReviewsHelper.save>[0] = {}
        if ('shown' in body) changes.shown = clean('shown', body.shown) === 1
        if ('minRating' in body) changes.minRating = Math.max(1, Number(clean('rating', body.minRating)))
        if ('placeId' in body) {
            changes.placeId = String(body.placeId ?? '').trim()
            if (!/^[\w-]{0,300}$/.test(changes.placeId)) return ResponseHelper.validationError(event, 'reviewsUnknownPlace')
            changes.placeName = changes.placeId ? String(body.placeName ?? '').trim().slice(0, 200) : ''
        }
        if (!Object.keys(changes).length) return ResponseHelper.validationError(event, 'Nothing to update')
        await ReviewsHelper.save(changes)
        return this.admin(event)
    }

    async search(event: H3Event) {
        const query = String((await this.body(event))?.query ?? '').trim().slice(0, 120)
        if (!query) return ResponseHelper.validationError(event, 'reviewsSearchEmpty')
        try {
            return ResponseHelper.success(event, { places: await ReviewsHelper.search(query) })
        } catch (error) {
            return ResponseHelper.error(event, 'reviewsGoogleRefused', 400, 'VALIDATION_ERROR', { reason: (error as Error).message })
        }
    }

    async create(event: H3Event) {
        const body = (await this.body(event)) || {}
        const review: Record<string, string | number> = Object.fromEntries(EDITABLE.map(field => [field, clean(field, field === 'shown' ? true : body[field])]))
        const problem = EDITABLE.map(field => problemOf(field, review[field]!)).find(Boolean)
        if (problem) return ResponseHelper.validationError(event, problem)

        const id = DatabaseHelper.newId()
        await this.insert(`INSERT INTO dc_reviews (id, ${EDITABLE.join(', ')}) VALUES (?${', ?'.repeat(EDITABLE.length)})`, [id, ...EDITABLE.map(field => review[field])])
        return ResponseHelper.success(event, { review: { id, ...review } }, 201)
    }

    // Only the fields present in the body are changed
    async update(event: H3Event, args: RouteArgs) {
        const body = (await this.body(event)) || {}
        const fields = EDITABLE.filter(field => body[field] !== undefined)
        if (!fields.length) return ResponseHelper.validationError(event, 'Nothing to update')
        const values = fields.map(field => clean(field, body[field]))
        const problem = fields.map((field, i) => problemOf(field, values[i]!)).find(Boolean)
        if (problem) return ResponseHelper.validationError(event, problem)

        const changed = await this.execute(`UPDATE dc_reviews SET ${fields.map(field => `${field} = ?`).join(', ')} WHERE id = ?`, [...values, args.id])
        return this.changed(event, changed, args.id, 'Review not found')
    }

    async delete(event: H3Event, args: RouteArgs) {
        const changed = await this.execute('DELETE FROM dc_reviews WHERE id = ?', [args.id])
        return this.changed(event, changed, args.id, 'Review not found')
    }
}
