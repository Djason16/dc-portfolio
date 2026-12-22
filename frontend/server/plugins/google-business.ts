// Google listing (server/helpers/GoogleBusinessHelper.ts): 2 minutes after the start, then every 30 minutes, what failed is tried
// again, and the hours and closings are copied once a day. Nothing while Google is not linked, nor while building the site (prerender)
const FIRST_MS = 2 * 60 * 1000
const EVERY_MS = 30 * 60 * 1000

export default defineNitroPlugin(nitroApp => {
    if (import.meta.prerender) return
    const run = () => GoogleBusinessHelper.tick().catch(error => console.error('Google listing failed:', error.message))
    const first = setTimeout(run, FIRST_MS)
    const timer = setInterval(run, EVERY_MS)
    nitroApp.hooks.hook('close', () => { clearTimeout(first); clearInterval(timer) })
})
