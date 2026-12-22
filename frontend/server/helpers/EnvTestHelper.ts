import mysql from 'mysql2/promise'
import nodemailer from 'nodemailer'
import type { EnvValues } from './EnvHelper'
/*
 * The services of the .env tried with given values, before they are applied (admin > Environment). Nothing is sent, paid nor written:
 *   await EnvTestHelper.run(['database', 'emails'], values)   { database: { state: 'ok' | 'failed' | 'off', code?, reason? } }
 * code: a text of the admin; reason: the words of the service. A group without test is left out.
 */
export type EnvTest = { state: 'ok' | 'failed' | 'off', code?: string, reason?: string }

const TIMEOUT_MS = 8000
const failed = (code: string, reason = ''): EnvTest => ({ state: 'failed', code, reason: reason.slice(0, 300) })
const OFF: EnvTest = { state: 'off' }

const request = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) })
    return { status: response.status, data: await response.json().catch(() => ({})) as Record<string, any> }
}

const TESTS: Record<string, (env: EnvValues) => Promise<EnvTest>> = {
    // The base must be the one of the site: with an empty one, nobody could log in any more
    async database(env) {
        const connection = await mysql.createConnection({
            host: env.DB_HOST, port: Number(env.DB_PORT || 3306), user: env.DB_USER, password: env.DB_PASS, database: env.DB_NAME, connectTimeout: TIMEOUT_MS,
        })
        try {
            const [rows] = await connection.query('SELECT COUNT(*) AS total FROM dc_users')
            return Number((rows as { total: number }[])[0]?.total) ? { state: 'ok' } : failed('envDbEmpty')
        } catch (error) {
            return (error as { code?: string }).code === 'ER_NO_SUCH_TABLE' ? failed('envDbEmpty') : failed('envTestRefused', (error as Error).message)
        } finally {
            connection.destroy()
        }
    },

    // Connection and login only: no e-mail leaves
    async emails(env) {
        if (env.MAIL_LOG_ONLY === 'true') return process.env.NODE_ENV === 'production' ? failed('envMailLogOnly') : { state: 'ok', code: 'envMailLogOnly' }
        const transport = nodemailer.createTransport({
            host: env.SMTP_HOST, port: Number(env.SMTP_PORT), secure: env.SMTP_SECURE === 'true', auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
            connectionTimeout: TIMEOUT_MS, greetingTimeout: TIMEOUT_MS, socketTimeout: TIMEOUT_MS,
        })
        try {
            await transport.verify()
            return { state: 'ok' }
        } finally {
            transport.close()
        }
    },

    async telegram(env) {
        if (!env.TELEGRAM_BOT_TOKEN) return OFF
        const { data } = await request(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getMe`)
        return data.ok ? { state: 'ok', reason: `@${data.result?.username}` } : failed('envTestRefused', String(data.description ?? ''))
    },

    // 403: a key with limited rights, but a real one
    async payments(env) {
        if (!env.STRIPE_SECRET_KEY) return OFF
        const { status, data } = await request('https://api.stripe.com/v1/balance', { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } })
        if (status !== 200 && status !== 403) return failed('envTestRefused', status === 401 ? 'HTTP 401' : String(data.error?.message ?? `HTTP ${status}`))
        return { state: 'ok', code: env.STRIPE_SECRET_KEY.includes('_test_') ? 'envStripeTest' : 'envStripeLive' }
    },

    async einvoice(env) {
        if (env.SUPERPDP_MOCK === 'true') return { state: 'ok', code: 'envMock' }
        if (!env.SUPERPDP_CLIENT_ID || !env.SUPERPDP_CLIENT_SECRET) return OFF
        const { status } = await request('https://api.superpdp.tech/oauth2/token', {
            method: 'POST', body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env.SUPERPDP_CLIENT_ID, client_secret: env.SUPERPDP_CLIENT_SECRET }),
        })
        return status === 200 ? { state: 'ok' } : failed('envTestRefused', `HTTP ${status}`)
    },

    // A false code is always refused; "invalid_client" says that the two keys themselves are wrong
    async google(env) {
        if (!env.GOOGLE_BUSINESS_CLIENT_ID || !env.GOOGLE_BUSINESS_CLIENT_SECRET) return OFF
        const { data } = await request('https://oauth2.googleapis.com/token', {
            method: 'POST', body: new URLSearchParams({
                grant_type: 'authorization_code', code: 'test', client_id: env.GOOGLE_BUSINESS_CLIENT_ID, client_secret: env.GOOGLE_BUSINESS_CLIENT_SECRET,
                redirect_uri: GoogleBusinessHelper.redirectUri(),
            }),
        })
        return ['invalid_client', 'unauthorized_client'].includes(data.error) || !data.error ? failed('envTestRefused', String(data.error_description ?? data.error ?? '')) : { state: 'ok' }
    },
}

export const EnvTestHelper = {
    groups: Object.keys(TESTS),

    async run(groups: string[], env: EnvValues): Promise<Record<string, EnvTest>> {
        const asked = groups.filter(group => TESTS[group])
        const results = await Promise.all(asked.map(group => TESTS[group]!(env).catch((error: Error) => {
            // The address of a call can hold a token: never given back
            const reason = error.name === 'TimeoutError' ? '' : error.message.replace(/bot\d+:[\w-]+/g, 'bot••••')
            return failed(reason ? 'envTestRefused' : 'envTestTimeout', reason)
        })))
        return Object.fromEntries(asked.map((group, index) => [group, results[index]!]))
    },
}
