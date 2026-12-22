import { chmod, copyFile, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'
import { envError } from '../../utils/envKeys'

/*
 * Environment files (DC Scaffold convention: https://tools.djason-chery.dev/en/scaffold/): .env in development, .env.production in production.
 * Read with the parser of Node.js, the one of the start of the server (--env-file): what the admin shows is what the server gets.
 *   await EnvHelper.save({ KEY: 'value' })   written, then applied at once (process.env): gives back the keys that changed
 *   await EnvHelper.undo()                   back to the file of before the last change (<file>.previous), and forth
 *   await EnvHelper.reload(accept)           a file changed by hand on the server, applied without a restart (plugins/env-watch.ts)
 *
 * Plain Node.js module (no Nitro auto-import): nuxt.config.ts imports it too.
 */
export type EnvValues = Record<string, string>

// Keys accepted by the admin editor: letters, digits and underscores only
const KEY_PATTERN = /^[A-Z][A-Z0-9_]*$/
// Values never sent to the browser (passwords, keys, tokens, bank details, security answer): only •••• and their last 4 characters
const SECRET_WORDS = ['SECRET', 'PASS', 'KEY', 'TOKEN', 'CREDENTIAL', 'IBAN', 'BIC', 'ANSWER']
const isSecret = (key: string) => SECRET_WORDS.some(word => key.includes(word))
// Last 4 characters only for a long value (a short password would be half given away)
const mask = (value: string) => value ? `••••${value.length >= 12 ? value.slice(-4) : ''}` : ''

/** Absolute path of the .env file of the current mode. */
export const envFilePath = (mode = process.env.NODE_ENV, cwd = process.cwd()) =>
    resolve(cwd, mode === 'production' ? '.env.production' : '.env')
const previousPath = () => `${envFilePath()}.previous`

const parse = (content: string) => parseEnv(content.replace(/^\uFEFF/, '')) as EnvValues
const readContent = (path = envFilePath()) => readFile(path, 'utf-8')

// Value written to the file: as it is when it is plain, else in the first quotes it does not contain (a # alone would cut it)
const formatValue = (value: string) => {
    if (/^[\w@%+=:,./-]*$/.test(value)) return value
    const quote = ['\'', '"', '`'].find(q => !value.includes(q) && !(q === '"' && value.includes('\\')))
    if (!quote) throw new Error('envUnwritable')
    return `${quote}${value}${quote}`
}

const differences = (before: EnvValues, after: EnvValues) =>
    [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(key => (before[key] ?? '') !== (after[key] ?? ''))

// The content with its new values: comments, blank lines, order and line ends kept; a key written twice gets the value twice
const withValues = (content: string, updates: EnvValues) => {
    const end = content.includes('\r\n') ? '\r\n' : '\n'
    const missing = new Set(Object.keys(updates))
    const lines = content.split(/\r?\n/).map(line => {
        const key = /^\s*(?:export\s+)?([\w.-]+)\s*=/.exec(line)?.[1]
        if (!key || !(key in updates)) return line
        missing.delete(key)
        return `${key}=${formatValue(updates[key]!)}`
    })
    while (missing.size && lines.at(-1) === '') lines.pop()
    for (const key of missing) lines.push(`${key}=${formatValue(updates[key]!)}`)
    const next = lines.join(end) + (missing.size ? end : '')
    // Read back before it is written: refused when the server would read a value differently, the ones not touched included
    if (differences({ ...parse(content), ...updates }, parse(next)).length) throw new Error('envUnwritable')
    return next
}

// Written beside, then put in place at once: a server stopped in the middle never leaves half a file
const replaceFile = async (path: string, content: string) => {
    const draft = `${path}.tmp`
    const mode = (await stat(path).catch(() => null))?.mode ?? 0o600
    await writeFile(draft, content, { encoding: 'utf-8', mode: 0o600 })
    await chmod(draft, mode).catch(() => null)
    try {
        await rename(draft, path)
    } catch {
        // A file the system does not let replace (mounted alone, open elsewhere): written in place
        await writeFile(path, content, 'utf-8')
        await rm(draft, { force: true })
    }
}

// Applied at once, no rebuild nor restart: process.env is read on each use (useLiveConfig, Super PDP...). Never the mode: it names the file
const apply = (values: EnvValues, keys: string[]) => {
    const applied = keys.filter(key => key !== 'NODE_ENV')
    for (const key of applied) process.env[key] = values[key] ?? ''
    return applied
}

// The values the server uses, and the date of the file they come from: another date is a change made by hand
let seen: { values: EnvValues, at: number } | null = null
let waiting = 0
const remember = async (values: EnvValues, inFile = values) => {
    // Values typed by hand and not applied yet: date 0, for reload() to look at them
    seen = { values, at: differences(values, inFile).length ? 0 : (await stat(envFilePath())).mtimeMs }
}

// One change of the file at a time
let queue: Promise<unknown> = Promise.resolve()
const inTurn = <T>(task: () => Promise<T>): Promise<T> => {
    const next = queue.then(task)
    queue = next.catch(() => null)
    return next
}

export const EnvHelper = {
    /** Every KEY=value of the current .env file. */
    read: async () => parse(await readContent()),

    isSecret,

    /** Every KEY=value for the admin editor: secret values masked; masked = names of the masked keys. */
    async readMasked() {
        const env = await EnvHelper.read()
        const masked = Object.keys(env).filter(isSecret)
        for (const key of masked) env[key] = mask(env[key] ?? '')
        return { env, masked }
    },

    /** Real changes sent by the editor, spaces around taken off: without a value equal to the current one, nor a secret sent back masked. */
    async changesOnly(updates: Record<string, unknown>): Promise<EnvValues> {
        const env = await EnvHelper.read()
        return Object.fromEntries(Object.entries(updates).map(([key, value]) => [key, String(value ?? '').replace(/[\r\n]+/g, ' ').trim()] as const)
            .filter(([key, text]) => text !== (env[key] ?? '') && !(text && isSecret(key) && text === mask(env[key] ?? ''))))
    },

    /** The first value refused: { key, error } (error: a text of the admin), or null. */
    invalidValue(updates: EnvValues) {
        for (const [key, value] of Object.entries(updates)) {
            const error = envError(key, value)
            if (error) return { key, error }
        }
        return null
    },

    /**
     * A new server for the database or the emails without its password typed again: refused. The saved password would go to that
     * server, a way to read it for somebody who took the session of the admin.
     */
    async missingPassword(sent: Record<string, unknown>, updates: EnvValues) {
        const env = await EnvHelper.read()
        const pair = [['DB_HOST', 'DB_PASS'], ['SMTP_HOST', 'SMTP_PASS']].find(([host, pass]) =>
            updates[host!] && env[pass!] && (!sent[pass!] || String(sent[pass!]) === mask(env[pass!]!)))
        return pair ? { key: pair[1]!, error: 'envRetypePassword' } : null
    },

    /** Names of the keys the editor refuses (anything but A-Z, 0-9 and _). */
    invalidKeys: (updates: Record<string, unknown>) => Object.keys(updates).filter(key => !KEY_PATTERN.test(key)),

    /** Updates (or adds) keys; the file of before is kept for undo(). */
    save: (updates: EnvValues) => inTurn(async () => {
        const path = envFilePath()
        const content = await readContent(path)
        const next = withValues(content, updates)
        if (next === content) return []
        await copyFile(path, previousPath())
        await chmod(previousPath(), 0o600).catch(() => null)
        await replaceFile(path, next)
        const used = seen?.values ?? parse(content)
        await remember({ ...used, ...updates }, parse(next))
        return apply(updates, Object.keys(updates))
    }),

    /** What undo() would bring back: names of the keys and date of the last change, null when there is nothing to undo. */
    async previous() {
        try {
            const values = parse(await readContent(previousPath()))
            const keys = differences(await EnvHelper.read(), values)
            return keys.length ? { keys, values, at: (await stat(envFilePath())).mtime.toISOString() } : null
        } catch {
            return null
        }
    },

    /** The two files change places: a second undo brings the change back. */
    undo: () => inTurn(async () => {
        const [current, before] = [await readContent(), await readContent(previousPath())]
        await replaceFile(envFilePath(), before)
        await replaceFile(previousPath(), current)
        const values = parse(before)
        const changed = differences(seen?.values ?? parse(current), values)
        await remember(values)
        return apply(values, changed)
    }),

    /**
     * The file changed by hand (SFTP, terminal), read once it no longer moves (same date twice): accept(values, keys) says whether
     * it can be applied. Gives back the keys applied.
     */
    reload: (accept: (values: EnvValues, keys: string[]) => Promise<boolean>) => inTurn(async () => {
        const at = (await stat(envFilePath())).mtimeMs
        if (!seen) {
            await remember(await EnvHelper.read())
            return []
        }
        if (at === seen.at) return []
        if (at !== waiting) {
            waiting = at
            return []
        }
        const values = await EnvHelper.read()
        const keys = differences(seen.values, values)
        const accepted = !keys.length || await accept(values, keys)
        // Refused: not asked again before the file changes once more, compared then with what the server still uses
        seen = { values: accepted ? values : seen.values, at }
        return accepted ? apply(values, keys) : []
    }),
}
