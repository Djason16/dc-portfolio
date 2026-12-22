import type { H3Event } from 'h3'
import { envGroupOf } from '~/utils/envKeys'
/*
 * Editor of the .env file of the current mode (admin only, see server/helpers/EnvHelper.ts). Values are applied at once, without a restart.
 *   GET  /api/env        { env, masked: [names of the masked keys], previous: { keys, at } | null }, secrets masked (•••• + last 4)
 *   PUT  /api/env        { values: { KEY: value, ... }, force } together; a secret sent back masked stays. The services of these keys are
 *                        tried first (EnvTestHelper.ts): 409 { error: 'envTestFailed', tests, blocking } when one fails. force: written
 *                        all the same, except a database that does not answer (blocking): nobody could log in to put it right
 *   POST /api/env/test   { values } tries every service with these changes, writes nothing: { tests }
 *   POST /api/env/undo   back to the values of before the last change
 */
const isDatabase = (keys: string[]) => keys.some(key => key.startsWith('DB_'))

export default class EnvController extends Controller {
    static routes = { save: ['PUT', ''], test: ['POST', '/test'], undo: ['POST', '/undo'] }

    async getAll(event: H3Event) {
        try {
            const previous = await EnvHelper.previous()
            return ResponseHelper.success(event, { ...await EnvHelper.readMasked(), previous: previous && { keys: previous.keys, at: previous.at } })
        } catch {
            return ResponseHelper.serverError(event, 'envUnreadable')
        }
    }

    // The changes of a request, checked: { updates }, or the refusal already answered
    async changes(event: H3Event, values: unknown) {
        if (!values || typeof values !== 'object' || Array.isArray(values)) return { refusal: ResponseHelper.validationError(event, 'Invalid request body') }
        const invalid = EnvHelper.invalidKeys(values as Record<string, unknown>)
        if (invalid.length) return { refusal: ResponseHelper.validationError(event, `Invalid keys: ${invalid.join(', ')}`) }
        const updates = await EnvHelper.changesOnly(values as Record<string, unknown>)
        const refused = EnvHelper.invalidValue(updates) ?? await EnvHelper.missingPassword(values as Record<string, unknown>, updates)
        if (refused) return { refusal: ResponseHelper.error(event, refused.error, 400, 'VALIDATION_ERROR', { key: refused.key }) }
        return { updates }
    }

    async save(event: H3Event) {
        const { values, force } = await this.body(event)
        const { updates, refusal } = await this.changes(event, values)
        if (!updates) return refusal
        // Nothing really changed (same values, masked secrets sent back): the file is not touched
        if (!Object.keys(updates).length) return ResponseHelper.success(event, { changed: [] })

        const tests = await EnvTestHelper.run([...new Set(Object.keys(updates).map(envGroupOf))], { ...await EnvHelper.read(), ...updates })
        const blocking = tests.database?.state === 'failed'
        if (blocking || (force !== true && Object.values(tests).some(test => test.state === 'failed')))
            return ResponseHelper.error(event, 'envTestFailed', 409, 'CONFLICT', { tests, blocking })

        return this.apply(event, () => EnvHelper.save(updates), { tests })
    }

    async test(event: H3Event) {
        const { updates, refusal } = await this.changes(event, (await this.body(event)).values ?? {})
        if (!updates) return refusal
        return ResponseHelper.success(event, { tests: await EnvTestHelper.run(EnvTestHelper.groups, { ...await EnvHelper.read(), ...updates }) })
    }

    async undo(event: H3Event) {
        const previous = await EnvHelper.previous()
        if (!previous) return ResponseHelper.validationError(event, 'envNothingToUndo')
        if (isDatabase(previous.keys)) {
            const tests = await EnvTestHelper.run(['database'], previous.values)
            if (tests.database?.state === 'failed') return ResponseHelper.error(event, 'envTestFailed', 409, 'CONFLICT', { tests, blocking: true })
        }
        return this.apply(event, () => EnvHelper.undo())
    }

    // Written, then the connections opened again with the new keys of the database
    async apply(event: H3Event, write: () => Promise<string[]>, extra: Record<string, unknown> = {}) {
        try {
            const changed = await write()
            if (isDatabase(changed)) resetDatabasePool()
            console.log(`[ENV] changed from the admin: ${changed.join(', ')}`)
            return ResponseHelper.success(event, { changed, ...extra })
        } catch (error) {
            console.error('[ENV] not written:', (error as Error).message)
            const refused = (error as Error).message === 'envUnwritable'
            return ResponseHelper.error(event, refused ? 'envUnwritable' : 'envWriteFailed', refused ? 400 : 500, refused ? 'VALIDATION_ERROR' : 'SERVER_ERROR')
        }
    }
}
