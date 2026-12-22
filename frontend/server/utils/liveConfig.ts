/*
 * Runtime config that follows the .env without a rebuild or a restart. Nitro freezes useRuntimeConfig() with the values
 * of the build; useLiveConfig() gives the same object with the keys below taken from process.env, which the server loads
 * from the .env file at start and which the env editor of the admin updates at once (EnvHelper.save), as well as a file changed by hand (plugins/env-watch.ts).
 *   const { smtpHost, db } = useLiveConfig()
 * A NUXT_... variable of the same key still wins (local runs of the build: NUXT_DB_HOST...).
 */
const ENV_PATHS: Record<string, string[]> = {
    DB_HOST: ['db', 'host'], DB_PORT: ['db', 'port'], DB_NAME: ['db', 'name'], DB_USER: ['db', 'user'], DB_PASS: ['db', 'pass'],
    STRIPE_SECRET_KEY: ['stripeSecretKey'], STRIPE_WEBHOOK_SECRET: ['stripeWebhookSecret'],
    ADMIN_EMAIL: ['adminEmail'], ADMIN_PASSWORD: ['adminPassword'], ADMIN_NAME: ['adminName'], SECURITY_ANSWER: ['securityAnswer'],
    SMTP_HOST: ['smtpHost'], SMTP_PORT: ['smtpPort'], SMTP_SECURE: ['smtpSecure'], SMTP_USER: ['smtpUser'], SMTP_PASS: ['smtpPass'],
    BANK_IBAN: ['bankIban'], BANK_BIC: ['bankBic'], MYMEMORY_EMAIL: ['mymemoryEmail'], GOOGLE_MAPS_API_KEY: ['googleMapsApiKey'],
    STUN_URLS: ['stunUrls'], TURN_URLS: ['turnUrls'], TURN_USERNAME: ['turnUsername'], TURN_CREDENTIAL: ['turnCredential'],
    TURN_SECRET: ['turnSecret'], BACKUP_KEY_SHA256: ['backupKeySha256'], NUXT_PUBLIC_FRONTEND_DOMAIN: ['public', 'frontendDomain'],
}

/** Keys of the .env that change the runtime config */
export const LIVE_CONFIG_KEYS = Object.keys(ENV_PATHS)

export const useLiveConfig = () => {
    const config = structuredClone(useRuntimeConfig()) as ReturnType<typeof useRuntimeConfig>
    for (const [key, path] of Object.entries(ENV_PATHS)) {
        const value = process.env[key]
        if (value === undefined || (!key.startsWith('NUXT_') && process.env[`NUXT_${key}`] !== undefined)) continue
        let target = config as Record<string, any>
        for (const part of path.slice(0, -1)) target = target[part] ??= {}
        target[path[path.length - 1]!] = value
    }
    return config
}
