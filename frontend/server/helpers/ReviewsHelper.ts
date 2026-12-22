/*
 * Client reviews of the home page: the ones of the Google listing and the ones added from the admin (dc_reviews), together.
 *   await ReviewsHelper.published()       what the site shows: { shown, minRating, google, reviews }, the newest first
 *   await ReviewsHelper.settings()        { shown, placeId, placeName, minRating } (dc_settings « reviews »)
 *   await ReviewsHelper.save({ shown })   any of them; returns the settings
 *   await ReviewsHelper.search('name')    the Google listings of this name: [{ id, name, address, rating, total }]
 *   await ReviewsHelper.googleState()     { key, found, rating, total, error } for the admin
 *
 * Google: Places API (New), with the GOOGLE_MAPS_API_KEY of the .env (that API must be allowed for the key). It gives 5 reviews at most,
 * chosen by Google. Read by the server only (the visitors send nothing to Google), kept 6 hours in memory, never in the database (terms
 * of Google); while it is read again the old answer is served, and the first page after a start waits 1.5 s at most.
 */
const API = 'https://places.googleapis.com/v1'
const SETTING = 'reviews'
const MAX_AGE = 6 * 60 * 60 * 1000
// After a failure, tried again 10 minutes later
const RETRY_AFTER = 10 * 60 * 1000
const TIMEOUT = 8000
const FIRST_WAIT = 1500
// Reviews on the site at most: the newest ones
const MOST = 6

export type Review = { id: string, source: 'google' | 'direct', author: string, role: string, url: string, rating: number, date: string, text_fr: string, text_en: string }
type Place = { rating: number | null, total: number, url: string, writeUrl: string, reviews: Review[] }
type Settings = { shown: boolean, placeId: string, placeName: string, minRating: number }

const DEFAULTS: Settings = { shown: true, placeId: '', placeName: '', minRating: 1 }

let cache: { id: string, at: number, place: Place | null, error: string } | null = null
let reading: { id: string, done: Promise<void> } | null = null

const apiKey = () => String(useLiveConfig().googleMapsApiKey ?? '')

const call = async (path: string, fields: string, body?: Record<string, unknown>) => {
    const response = await fetch(`${API}/${path}`, {
        method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT),
        headers: { 'X-Goog-Api-Key': apiKey(), 'X-Goog-FieldMask': fields, 'Content-Type': 'application/json' },
    })
    const data = await response.json().catch(() => ({})) as Record<string, any>
    if (!response.ok) throw new Error(String(data.error?.message ?? `HTTP ${response.status}`))
    return data
}

// Only a web address of Google goes in a link of the page
const googleUrl = (value: unknown) => /^https:\/\/([\w-]+\.)*google\.[a-z.]+\//.test(String(value ?? '')) ? String(value) : ''

const readPlace = async (id: string): Promise<Place> => {
    const data = await call(`places/${encodeURIComponent(id)}?languageCode=fr`, 'rating,userRatingCount,reviews,googleMapsUri')
    const reviews = ((data.reviews ?? []) as Record<string, any>[]).flatMap((review, i): Review[] => {
        // The words of the client, never the translation of Google; a mark without words is not shown
        const text = String(review.originalText?.text ?? review.text?.text ?? '').trim()
        return text ? [{
            id: `google-${i}`, source: 'google', author: String(review.authorAttribution?.displayName ?? 'Google'), role: '',
            url: googleUrl(review.authorAttribution?.uri), rating: Number(review.rating) || 0,
            date: String(review.publishTime ?? '').slice(0, 10), text_fr: text, text_en: text,
        }] : []
    })
    return {
        rating: typeof data.rating === 'number' ? Math.round(data.rating * 10) / 10 : null, total: Number(data.userRatingCount) || 0,
        url: googleUrl(data.googleMapsUri), writeUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(id)}`, reviews,
    }
}

// Reads the listing once at a time; a failure keeps the last good answer
const refresh = (id: string) => {
    if (reading?.id === id) return reading.done
    const done = readPlace(id)
        .then(place => ({ place, error: '' }))
        .catch((error: Error) => {
            console.warn('[reviews] Google:', error.message)
            return { place: cache?.id === id ? cache.place : null, error: error.message }
        })
        .then(answer => {
            // Another listing chosen meanwhile: this answer is not the one of the site any more
            if (reading?.done === done) cache = { id, at: Date.now(), ...answer }, reading = null
        })
    reading = { id, done }
    return done
}

const placeOf = async (id: string, wait: number) => {
    if (!id || !apiKey()) return null
    const known = cache?.id === id ? cache : null
    if (known && Date.now() - known.at < (known.error ? RETRY_AFTER : MAX_AGE)) return known.place
    const done = refresh(id)
    if (known?.place) return known.place
    let timer: ReturnType<typeof setTimeout> | undefined
    await Promise.race([done, new Promise(resolve => { timer = setTimeout(resolve, wait) })])
    clearTimeout(timer)
    return cache?.id === id ? cache.place : null
}

export const ReviewsHelper = {
    async settings(): Promise<Settings> {
        const row = await DatabaseHelper.fetchOne('SELECT value FROM dc_settings WHERE `key` = ?', [SETTING])
        try { return { ...DEFAULTS, ...JSON.parse(row?.value || '{}') } } catch { return DEFAULTS }
    },

    async save(changes: Partial<Settings>) {
        const settings = { ...await ReviewsHelper.settings(), ...changes }
        await DatabaseHelper.execute('INSERT INTO dc_settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [SETTING, JSON.stringify(settings)])
        return settings
    },

    async published() {
        const { shown, placeId, minRating } = await ReviewsHelper.settings()
        if (!shown) return { shown, minRating, google: null, reviews: [] as Review[] }
        const [place, rows] = await Promise.all([
            placeOf(placeId, FIRST_WAIT),
            DatabaseHelper.fetchAll('SELECT id, author, role, rating, review_date, text_fr, text_en FROM dc_reviews WHERE shown = 1'),
        ])
        const own = rows.map((row): Review => ({
            id: row.id, source: 'direct', author: row.author, role: row.role, url: '', rating: Number(row.rating),
            date: String(row.review_date).slice(0, 10), text_fr: row.text_fr, text_en: row.text_en || row.text_fr,
        }))
        const { reviews = [], ...google } = place ?? {}
        return {
            shown, minRating, google: place ? google as Omit<Place, 'reviews'> : null,
            reviews: [...reviews.filter(review => review.rating >= minRating), ...own].sort((a, b) => b.date.localeCompare(a.date)).slice(0, MOST),
        }
    },

    async search(query: string) {
        // A business without a public address (work at the client's) is left out by Google unless asked for
        const { places = [] } = await call('places:searchText', 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount',
            { textQuery: query, languageCode: 'fr', regionCode: 'FR', pageSize: 5, includePureServiceAreaBusinesses: true })
        return (places as Record<string, any>[]).map(place => ({
            id: String(place.id), name: String(place.displayName?.text ?? ''), address: String(place.formattedAddress ?? ''),
            rating: Number(place.rating) || 0, total: Number(place.userRatingCount) || 0,
        }))
    },

    async googleState() {
        const { placeId } = await ReviewsHelper.settings()
        const place = await placeOf(placeId, TIMEOUT)
        return { key: Boolean(apiKey()), found: place?.reviews.length ?? 0, rating: place?.rating ?? null, total: place?.total ?? 0, error: cache?.id === placeId ? cache.error : '' }
    },
}
