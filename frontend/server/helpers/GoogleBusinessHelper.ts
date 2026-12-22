import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto'
/*
 * The hours of the week and the closings of the site (admin > Availability) copied to the Google listing of the owner, one way: the site leads.
 * Official Business Profile API, no library. Google must first accept the access (docs 06, "Google listing").
 *   GoogleBusinessHelper.linkStart(userId) / linkFinish(...)   OAuth: the address of Google, then its answer
 *   await GoogleBusinessHelper.locations()                     the listings of the account; nothing leaves before one is chosen
 *   await GoogleBusinessHelper.choose('locations/123')         the listing to follow, checked with Google
 *   await GoogleBusinessHelper.sync()                          'off' | 'synced' | 'failed'; never throws
 *   await GoogleBusinessHelper.tick()                          tries again what failed, and once a day (plugins/google-business.ts)
 *
 * Keys in the .env: GOOGLE_BUSINESS_CLIENT_ID and GOOGLE_BUSINESS_CLIENT_SECRET, read on each use. Empty: all of this is off.
 * The refresh token stays in dc_google_business, encrypted with a key made from the client secret: a copy of the database alone
 * gives no access. The hours of the week on Google are replaced by those of the site. Of the special days, only those this site
 * sent are ever taken off the listing: those typed on Google by hand stay.
 */
const API = 'https://mybusinessbusinessinformation.googleapis.com/v1'
const SCOPE = 'https://www.googleapis.com/auth/business.manage'
const LINK_MS = 10 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
// The closings further than this wait for a later day (one entry per day on Google)
const DAYS_AHEAD = 366

const WEEK = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

type GoogleDate = { year: number, month: number, day: number }
type Period = { startDate: GoogleDate, closed?: boolean, [key: string]: unknown }
export type GoogleLocation = { id: string, name: string, address: string }

/** What Google refused: a text of the admin (code), with the words of Google (reason) */
export class GoogleError extends Error {
    constructor(public code: string, public reason = '') { super(reason || code) }
}

const clientId = () => process.env.GOOGLE_BUSINESS_CLIENT_ID ?? ''
const clientSecret = () => process.env.GOOGLE_BUSINESS_CLIENT_SECRET ?? ''
const redirectUri = () => `${(process.env.NUXT_PUBLIC_FRONTEND_DOMAIN ?? '').replace(/\/$/, '')}/api/google-business/callback`

// Links being opened (state -> who asked, secret of the exchange, expiry), and the access token of the hour
const pending = new Map<string, { userId: string, verifier: string, until: number }>()
let access = { token: '', refresh: '', until: 0 }
// One copy at a time: two closings changed quickly never cross
let queue: Promise<unknown> = Promise.resolve()

const cipherKey = () => Buffer.from(hkdfSync('sha256', clientSecret(), '', 'google-business', 32))
const encrypt = (text: string) => {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', cipherKey(), iv)
    const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')
}
// Unreadable (the client secret changed): Google has to be linked again
const decrypt = (text: string) => {
    try {
        const data = Buffer.from(text, 'base64')
        const decipher = createDecipheriv('aes-256-gcm', cipherKey(), data.subarray(0, 12))
        decipher.setAuthTag(data.subarray(12, 28))
        return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8')
    } catch {
        throw new GoogleError('googleExpired')
    }
}

const request = async (url: string, options: RequestInit) => {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) }).catch(() => { throw new GoogleError('googleUnreachable') })
    return { response, data: await response.json().catch(() => ({})) as Record<string, any> }
}

// Tokens of Google, from the code of the link or from the refresh token
const askToken = async (params: Record<string, string>) => {
    const { response, data } = await request('https://oauth2.googleapis.com/token', {
        method: 'POST', body: new URLSearchParams({ client_id: clientId(), client_secret: clientSecret(), ...params }),
    })
    if (response.ok && data.access_token) return data
    if (data.error === 'invalid_grant') throw new GoogleError('googleExpired')
    throw new GoogleError('googleRefused', String(data.error_description ?? data.error ?? `HTTP ${response.status}`))
}

const row = () => DatabaseHelper.fetchOne('SELECT * FROM dc_google_business WHERE id = 1')

const accessToken = async () => {
    const saved = await row()
    if (!saved) throw new GoogleError('googleNotLinked')
    if (access.refresh === saved.refresh_token && access.until > Date.now()) return access.token
    const data = await askToken({ grant_type: 'refresh_token', refresh_token: decrypt(saved.refresh_token) })
    access = { token: data.access_token, refresh: saved.refresh_token, until: Date.now() + (Number(data.expires_in) - 60) * 1000 }
    return access.token
}

const call = async (path: string, options: RequestInit = {}) => {
    const { response, data } = await request(`${API}/${path}`, {
        ...options, headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
    })
    if (response.ok) return data
    if (response.status === 401) {
        access.until = 0
        throw new GoogleError('googleExpired')
    }
    // Before Google accepts the access, the quota of the project is 0
    if (response.status === 429) throw new GoogleError('googleNotApproved')
    throw new GoogleError('googleRefused', String(data.error?.message ?? `HTTP ${response.status}`))
}

const dayOf = ({ year, month, day }: GoogleDate) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
const toGoogleDate = (day: string): GoogleDate => {
    const [year = 0, month = 0, date = 0] = day.split('-').map(Number)
    return { year, month, day: date }
}
const addDays = (day: string, count: number) => new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10)

/** Every closed day of the site from today on, each one once, in order */
const closedDays = async (today: string) => {
    const last = addDays(today, DAYS_AHEAD)
    const rows = await DatabaseHelper.fetchAll('SELECT start_date, end_date FROM dc_unavailability WHERE end_date >= ? AND start_date <= ?', [today, last])
    const days = new Set<string>()
    for (const { start_date, end_date } of rows) {
        const start = String(start_date).slice(0, 10)
        const end = String(end_date).slice(0, 10)
        for (let day = start < today ? today : start; day <= end && day <= last; day = addDays(day, 1)) days.add(day)
    }
    return [...days].sort()
}

const toGoogleTime = (time: string) => {
    const [hours = 0, minutes = 0] = time.split(':').map(Number)
    return { hours, minutes }
}

/** The open days of the week for Google (a day without valid hours is closed, the rule of BookingHelper) */
const weekPeriods = (schedule: Record<string, { start?: string, end?: string }>) => WEEK.flatMap((day, index) => {
    const { start, end } = schedule[String(index)] ?? {}
    return start && end && start < end ? [{ openDay: day, openTime: toGoogleTime(start), closeDay: day, closeTime: toGoogleTime(end) }] : []
})

/** The list to write on Google: the closed days of the site, and what was typed there by hand */
const mergePeriods = (current: Period[], days: string[], sent: string[], today: string): Period[] => {
    const kept = current.filter(period => {
        const day = dayOf(period.startDate)
        return day >= today && !days.includes(day) && !(period.closed && sent.includes(day))
    })
    return [...kept, ...days.map(day => ({ startDate: toGoogleDate(day), closed: true }))]
        .sort((a, b) => dayOf(a.startDate).localeCompare(dayOf(b.startDate)))
}

const copyHours = async (): Promise<'off' | 'synced' | 'failed'> => {
    try {
        const saved = GoogleBusinessHelper.isConfigured() ? await row() : null
        if (!saved?.location) return 'off'
        try {
            const calendar = await DatabaseHelper.fetchOne('SELECT timezone, schedule FROM dc_calendar_settings LIMIT 1')
            const today = new Intl.DateTimeFormat('fr-CA', { timeZone: BookingHelper.validZone(calendar?.timezone) ?? 'Europe/Paris' }).format(Date.now())
            const days = await closedDays(today)
            const listing = await call(`${saved.location}?readMask=specialHours`)
            const periods = mergePeriods(listing.specialHours?.specialHourPeriods ?? [], days, JSON.parse(saved.sent_days || '[]'), today)
            // Not one open day in the week: the hours on Google stay (it refuses special hours without hours of the week)
            const week = weekPeriods(JSON.parse(calendar?.schedule || '{}'))
            await call(`${saved.location}?updateMask=${week.length ? 'regularHours,' : ''}specialHours`, {
                method: 'PATCH', body: JSON.stringify({ ...(week.length ? { regularHours: { periods: week } } : {}), specialHours: { specialHourPeriods: periods } }),
            })
            await DatabaseHelper.execute("UPDATE dc_google_business SET sent_days = ?, error = '', reason = '', synced_at = UTC_TIMESTAMP() WHERE id = 1", [JSON.stringify(days)])
            return 'synced'
        } catch (error) {
            const { code, reason } = error instanceof GoogleError ? error : new GoogleError('googleRefused', (error as Error).message)
            console.error(`Google listing not updated: ${code} ${reason}`)
            await DatabaseHelper.execute('UPDATE dc_google_business SET error = ?, reason = ? WHERE id = 1', [code, reason.slice(0, 500)])
            return 'failed'
        }
    } catch (error) {
        // The database itself: a closing already saved never fails because of Google
        console.error('Google listing not updated:', (error as Error).message)
        return 'failed'
    }
}

export const GoogleBusinessHelper = {
    isConfigured: () => Boolean(clientId() && clientSecret()),
    redirectUri,

    /** For the admin: never the token */
    async state() {
        const saved = await row()
        return {
            on: GoogleBusinessHelper.isConfigured(), linked: Boolean(saved), location: saved?.location ?? '', locationName: saved?.location_name ?? '',
            error: saved?.error ?? '', reason: saved?.reason ?? '',
            syncedAt: saved?.synced_at ? new Date(BookingHelper.fromSqlUtc(saved.synced_at)).toISOString() : '',
        }
    },

    /** Address of Google where the owner accepts (10 minutes) */
    linkStart(userId: string) {
        for (const [old, link] of pending) if (link.until < Date.now()) pending.delete(old)
        const state = randomBytes(24).toString('base64url')
        const verifier = randomBytes(48).toString('base64url')
        pending.set(state, { userId, verifier, until: Date.now() + LINK_MS })
        return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
            client_id: clientId(), redirect_uri: redirectUri(), response_type: 'code', scope: SCOPE, state,
            access_type: 'offline', prompt: 'consent select_account',
            code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
        })}`
    },

    /** Back from Google: the token saved, no listing chosen yet */
    async linkFinish(userId: string, state: string, code: string) {
        const link = pending.get(state)
        pending.delete(state)
        if (!link || link.userId !== userId || link.until < Date.now()) throw new GoogleError('googleLinkExpired')
        if (!code) throw new GoogleError('googleCancelled')
        const data = await askToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), code_verifier: link.verifier })
        // The box of the listing can be left unticked on the page of Google
        if (!data.refresh_token || !String(data.scope ?? '').split(' ').includes(SCOPE)) throw new GoogleError('googleNoScope')
        // The same listing goes on when Google is only linked again (choose() checks that the account manages it)
        await DatabaseHelper.execute(`INSERT INTO dc_google_business (id, refresh_token) VALUES (1, ?)
            ON DUPLICATE KEY UPDATE refresh_token = VALUES(refresh_token), error = '', reason = ''`, [encrypt(data.refresh_token)])
    },

    /** Every listing the account manages */
    async locations(): Promise<GoogleLocation[]> {
        const list: GoogleLocation[] = []
        let page = ''
        do {
            const data = await call(`accounts/-/locations?${new URLSearchParams({ readMask: 'name,title,storefrontAddress', pageSize: '100', ...(page ? { pageToken: page } : {}) })}`)
            for (const { name, title, storefrontAddress } of data.locations ?? [])
                list.push({ id: name, name: title, address: [storefrontAddress?.postalCode, storefrontAddress?.locality].filter(Boolean).join(' ') })
            page = data.nextPageToken ?? ''
        } while (page)
        return list
    },

    async choose(id: string) {
        const location = (await GoogleBusinessHelper.locations()).find(item => item.id === id)
        if (!location) throw new GoogleError('googleUnknownLocation')
        // Another listing: nothing was sent to it yet
        await DatabaseHelper.execute(`UPDATE dc_google_business SET sent_days = IF(location = ?, sent_days, '[]'), location = ?, location_name = ? WHERE id = 1`,
            [location.id, location.id, location.name])
        return GoogleBusinessHelper.sync()
    },

    sync(): Promise<'off' | 'synced' | 'failed'> {
        const next = queue.then(copyHours)
        queue = next
        return next
    },

    async tick() {
        if (!GoogleBusinessHelper.isConfigured()) return
        const saved = await row()
        if (!saved?.location) return
        const old = !saved.synced_at || Date.now() - BookingHelper.fromSqlUtc(saved.synced_at) > DAY_MS
        if (saved.error || old) await GoogleBusinessHelper.sync()
    },

    /** The site forgets Google, and Google the site; the hours already on the listing stay */
    async unlink() {
        const saved = await row()
        await DatabaseHelper.execute('DELETE FROM dc_google_business WHERE id = 1')
        access = { token: '', refresh: '', until: 0 }
        if (!saved) return
        try {
            await request('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: decrypt(saved.refresh_token) }) })
        } catch (error) {
            console.warn('Google access not revoked:', (error as Error).message)
        }
    },
}
