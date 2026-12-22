/*
 * The variables of the .env file as admin > Environment knows them, in the order of .env.example (used by the browser and the server:
 * no secret here). A new variable: here, in .env.example, and its text env_<KEY> (plugins/translations/pages/admin/environment.ts).
 *   options    the only values accepted (a list instead of a field)       check      format of the value, with the text of its error
 *   required   never emptied (the site or the login needs it)             fixed      shown, never changed from the admin
 *   note       text said under the name (applied at the next build, used once...)
 */
export type EnvRule = { options?: string[], check?: [(value: string) => boolean, string], required?: boolean, fixed?: boolean, note?: string }

const matches = (pattern: RegExp, error: string): EnvRule['check'] => [value => pattern.test(value), error]
const BOOLEAN = ['', 'true', 'false']
const servers = (schemes: string) => matches(new RegExp(`^(${schemes}):[^\\s,]+(,\\s*(${schemes}):[^\\s,]+)*$`, 'i'), 'envBadServers')
const email = matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'envBadEmail')
const port: EnvRule['check'] = [value => /^\d+$/.test(value) && Number(value) > 0 && Number(value) < 65536, 'envBadPort']

// Check digits of an IBAN (ISO 7064, mod 97): one wrong figure is seen
const isIban = (value: string) => {
    const iban = value.replace(/\s/g, '').toUpperCase()
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false
    const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, letter => String(letter.charCodeAt(0) - 55))
    return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1
}

export const ENV_GROUPS: Record<string, Record<string, EnvRule>> = {
    mode: { NODE_ENV: { fixed: true } },
    site: { NUXT_PUBLIC_FRONTEND_DOMAIN: { required: true, note: 'envNoteBuild', check: matches(/^https?:\/\/[^\s/]+(\/[^\s]*)?$/, 'envBadUrl') } },
    database: { DB_HOST: { required: true }, DB_PORT: { check: port }, DB_NAME: { required: true }, DB_USER: { required: true }, DB_PASS: {} },
    admin: { ADMIN_EMAIL: { note: 'envNoteFirst', check: email }, ADMIN_PASSWORD: { note: 'envNoteFirst' }, ADMIN_NAME: { note: 'envNoteFirst' }, SECURITY_ANSWER: { required: true } },
    emails: {
        SMTP_HOST: { required: true }, SMTP_PORT: { required: true, check: port }, SMTP_SECURE: { options: BOOLEAN }, SMTP_USER: { required: true },
        SMTP_PASS: {}, MAIL_LOG_ONLY: { options: BOOLEAN },
    },
    telegram: { TELEGRAM_BOT_TOKEN: { check: matches(/^\d+:[\w-]{30,}$/, 'envBadTelegram') } },
    payments: {
        STRIPE_SECRET_KEY: { check: matches(/^(sk|rk)_(test|live)_\w+$/, 'envBadStripe') },
        STRIPE_WEBHOOK_SECRET: { check: matches(/^whsec_\S+$/, 'envBadWebhook') },
    },
    bank: { BANK_IBAN: { check: [isIban, 'envBadIban'] }, BANK_BIC: { check: matches(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/i, 'envBadBic') } },
    einvoice: {
        // The credentials go with each call: no other address
        SUPERPDP_API_URL: { check: matches(/^https:\/\/api\.superpdp\.tech\/*$/, 'envSuperPdpUrl') },
        SUPERPDP_ENV: { options: ['', 'sandbox', 'production'] }, SUPERPDP_CLIENT_ID: {}, SUPERPDP_CLIENT_SECRET: {}, SUPERPDP_MOCK: { options: BOOLEAN },
    },
    translation: { MYMEMORY_EMAIL: { check: email } },
    area: { GOOGLE_MAPS_API_KEY: {} },
    google: { GOOGLE_BUSINESS_CLIENT_ID: { check: matches(/\.apps\.googleusercontent\.com$/, 'envBadGoogleId') }, GOOGLE_BUSINESS_CLIENT_SECRET: {} },
    video: { STUN_URLS: { check: servers('stuns?') }, TURN_URLS: { check: servers('turns?') }, TURN_USERNAME: {}, TURN_CREDENTIAL: {}, TURN_SECRET: {} },
    backup: { BACKUP_KEY_SHA256: { check: matches(/^[a-f0-9]{64}$/i, 'envBadHash') } },
}

const RULES: Record<string, EnvRule> = Object.assign({}, ...Object.values(ENV_GROUPS))

export const envRule = (key: string): EnvRule => RULES[key] ?? {}
export const isKnownEnv = (key: string) => key in RULES
export const envGroupOf = (key: string) => Object.keys(ENV_GROUPS).find(group => key in ENV_GROUPS[group]!) ?? 'others'

/** What is wrong with a value (key of a text of the admin), or an empty text */
export const envError = (key: string, value: string) => {
    const { options, check, required, fixed } = envRule(key)
    if (fixed) return 'envFixed'
    if (options) return options.includes(value) ? '' : 'envBadChoice'
    if (!value) return required ? 'envRequired' : ''
    return check && !check[0](value) ? check[1] : ''
}
