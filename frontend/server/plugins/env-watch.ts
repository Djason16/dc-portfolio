// The .env.production changed by hand on the server (SFTP, terminal): applied within 30 s, without a restart (EnvHelper.reload). A file
// without its database, or whose new database does not answer, is not applied. In development, Nuxt restarts by itself on a change
const EVERY_MS = 15 * 1000

export default defineNitroPlugin(nitroApp => {
    if (import.meta.prerender || import.meta.dev) return
    const accept = async (values: Record<string, string>, keys: string[]) => {
        const ok = Boolean(values.DB_HOST) && (!keys.some(key => key.startsWith('DB_')) || (await EnvTestHelper.run(['database'], values)).database?.state === 'ok')
        if (!ok) console.error('[ENV] file changed by hand, not applied: its database does not answer')
        return ok
    }
    const run = async () => {
        const changed = await EnvHelper.reload(accept)
        if (!changed.length) return
        if (changed.some(key => key.startsWith('DB_'))) resetDatabasePool()
        console.log(`[ENV] file changed by hand, applied: ${changed.join(', ')}`)
    }
    // No file (variables given by the host): nothing to follow
    const check = () => run().catch(() => null)
    check()
    const timer = setInterval(check, EVERY_MS)
    nitroApp.hooks.hook('close', () => clearInterval(timer))
})
