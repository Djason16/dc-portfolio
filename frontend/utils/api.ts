/**
 * dc-scaffold: adapted (onDataWritten: the live data of the admin, utils/liveData.ts)
 *
 * Client for the project API.
 * Auto-imported by Nuxt: api.get('/products') anywhere (calls /api/products).
 *
 *   await api.get('/products')
 *   await api.post('/products', { name: 'Shirt' })      // JSON body
 *   await api.post('/media', formData)                  // FormData sent as-is
 *   await api.put('/products/1', data)
 *   await api.patch('/products/1', data)
 *   await api.delete('/products/1')
 *   await api.upload('/media', formData, (percent) => {})
 *   await api.download('/products/export', 'products.csv')
 *
 * Every call resolves (never throws) to:
 *   success -> the JSON returned by the API, e.g. { success: true, products: [...] }
 *   failure -> { success: false, error: 'message', status: 404, ...API fields }
 */
import { useRequestEvent, useRuntimeConfig } from '#imports'
import { trackBusy } from './busyButton'

// First display of a page (on the server): the API is called inside Nuxt, without going through the network
const requestFetch = () => {
    try { return useRequestEvent()?.fetch } catch { return undefined }
}
const fetch = (url: string, options?: RequestInit) => ((import.meta.server && requestFetch()) || globalThis.fetch)(url, options)

// Answer of every call: the JSON of the API, or a failure
export type ApiResult = { success: boolean, error?: string, status?: number, [key: string]: any }
export type RequestHeaders = Record<string, string>

// '/products' -> 'http://localhost:8000/products' (same site, under /api)
const buildUrl = (endpoint: string) => `${ useRuntimeConfig().app.baseURL.replace(/\/$/, '') + '/api' }${endpoint}`

// Debug logs in development only
const log = (...args: any[]) => import.meta.dev && console.log('[API]', ...args)

const failure = (error: string, status: number = 0, data: object = {}): ApiResult => ({ ...data, success: false, error, status })

// Same rule for fetch and XHR: OK + JSON -> data, otherwise a failure
const toResult = (ok: boolean, status: number, data: any): ApiResult => {
    if (!data) return failure(`Invalid response (HTTP ${status})`, status)
    return ok ? data : failure(data.error || `HTTP ${status}`, status, data)
}

// Turns network errors (server down, CORS...) into a failure instead of an exception; the button clicked shows it is
// loading meanwhile (utils/busyButton.ts)
const safely = async (label: string, request: () => Promise<ApiResult>): Promise<ApiResult> => {
    try {
        return await trackBusy(request)
    } catch (err) {
        console.error('[API]', label, err)
        return failure((err instanceof Error && err.message) || 'Unable to contact the server.')
    }
}

const readJson = async (res: Response) =>
    res.headers.get('content-type')?.includes('application/json') ? res.json() : null

// JSON bodies are stringified, FormData is sent untouched (the browser sets its boundary)
const buildOptions = (method: string, body: any, headers: RequestHeaders = {}): RequestInit => {
    const isJson = body && !(body instanceof FormData)
    return {
        method,
        credentials: 'include',
        headers: isJson ? { 'Content-Type': 'application/json', ...headers } : headers,
        body: isJson ? JSON.stringify(body) : body ?? undefined,
    }
}

// Told of the tables a request changed (header X-Data-Versions of the server): utils/liveData.ts, which keeps them
// as known (the page made these changes itself and already shows them)
let writeListener: ((endpoint: string, changes: string) => void) | null = null
export const onDataWritten = (listener: (endpoint: string, changes: string) => void) => { writeListener = listener }

// Single place where requests are sent: every shortcut below calls it
export const apiRequest = (endpoint: string, method = 'GET', body: any = null, headers: RequestHeaders = {}): Promise<ApiResult> =>
    safely(`${method} ${endpoint}`, async () => {
        log(method, endpoint, body instanceof FormData ? '[FormData]' : body ?? '')
        const res = await fetch(buildUrl(endpoint), buildOptions(method, body, headers))
        const changes = res.headers.get('x-data-versions')
        if (changes && writeListener) writeListener(endpoint, changes)
        return toResult(res.ok, res.status, await readJson(res))
    })

// POST with upload progress (fetch cannot report it, so XHR is used here)
const upload = (endpoint: string, formData: FormData, onProgress: (percent: number) => void = () => {}, headers: RequestHeaders = {}): Promise<ApiResult> =>
    new Promise((resolve) => {
        log('UPLOAD', endpoint)
        const xhr = new XMLHttpRequest()
        xhr.open('POST', buildUrl(endpoint))
        xhr.withCredentials = true
        Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value))

        xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
        xhr.onload = () => {
            let data: any = null
            try { data = JSON.parse(xhr.responseText) } catch { /* not JSON */ }
            resolve(toResult(xhr.status >= 200 && xhr.status < 300, xhr.status, data))
        }
        xhr.onerror = () => resolve(failure('Network error'))
        xhr.send(formData)
    })

// Downloads a file (CSV, PDF...) and opens the browser "save" dialog
const download = (endpoint: string, filename: string, headers: RequestHeaders = {}): Promise<ApiResult> =>
    safely(`DOWNLOAD ${endpoint}`, async () => {
        log('DOWNLOAD', endpoint, filename)
        const res = await fetch(buildUrl(endpoint), buildOptions('GET', null, headers))
        if (!res.ok) return toResult(false, res.status, await readJson(res))

        const link = document.createElement('a')
        link.href = URL.createObjectURL(await res.blob())
        link.download = filename
        link.click()
        URL.revokeObjectURL(link.href)

        return { success: true }
    })

export const api = {
    get: (endpoint: string, headers?: RequestHeaders) => apiRequest(endpoint, 'GET', null, headers),
    post: (endpoint: string, body?: any, headers?: RequestHeaders) => apiRequest(endpoint, 'POST', body, headers),
    put: (endpoint: string, body?: any, headers?: RequestHeaders) => apiRequest(endpoint, 'PUT', body, headers),
    patch: (endpoint: string, body?: any, headers?: RequestHeaders) => apiRequest(endpoint, 'PATCH', body, headers),
    delete: (endpoint: string, headers?: RequestHeaders) => apiRequest(endpoint, 'DELETE', null, headers),
    upload,
    download,
}
