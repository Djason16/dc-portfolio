import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { defineNuxtConfig } from 'nuxt/config';
import { envFilePath } from './server/helpers/EnvHelper';
import { TRAILING_SLASH_ENABLED } from './utils/pathHelpers';

// Private pages: out of sitemap.xml and closed to crawlers in robots.txt (admin, login, new password, the video rooms of the bookings,
// the personal room /room/ and the pages of the DC tools licences /licenses/)
const privateRoutes: string[] = ['/admin', '/login', '/reset-password', '/room', '/licenses']

// Environment file of the mode: .env in development, .env.production in production.
// For the build, .env.production wins over anything already read (Nuxt reads .env by itself first): the values of the server
// (database, Stripe, SMTP...) are written into the build, a value of development would go online
if (!process.env.CONFIG_LOADED) {
  const envPath = envFilePath(process.env.NODE_ENV || 'development')
  loadEnv({ path: envPath, quiet: true, override: process.env.NODE_ENV === 'production' })
  process.env.CONFIG_LOADED = 'true'
  console.log(`⚡ Loaded ${envPath}`)
}

// true with npm run dev, false for the production build
const isDev = process.env.NODE_ENV !== 'production'

export default defineNuxtConfig({
  // @ts-ignore — site is injected by @nuxtjs/sitemap
  site: {
    url: process.env.NUXT_PUBLIC_FRONTEND_DOMAIN,
    // Name shown at the top of sitemap.xml (the name of the logo, like the admin settings)
    name: 'Djason CHERY',
    trailingSlash: TRAILING_SLASH_ENABLED,
  },

  // Pages rendered on the server (SEO), styles of the whole site
  ssr: true,
  devtools: { enabled: isDev },
  compatibilityDate: '2024-11-01',
  // Fonts served by the site itself (no request to Google): Archivo in its expanded width (like the logo) for the titles
  // (base/fonts.css: the expanded semi bold alone, made by scripts/fonts.mjs; the variable font for any other width),
  // Barlow Condensed for the texts, labels and menus
  css: [
    '@fontsource-variable/archivo/wdth.css',
    '@fontsource/barlow-condensed/300.css', '@fontsource/barlow-condensed/400.css', '@fontsource/barlow-condensed/400-italic.css',
    '@fontsource/barlow-condensed/500.css', '@fontsource/barlow-condensed/600.css',
    '@/assets/css/base/fonts.css', '@/assets/css/main.css', '@/assets/css/font-awesome.css',
  ],

  // The CSS of the page written into the HTML: no stylesheet blocking the first paint on phones
  features: { inlineStyles: true },

  // Nuxt features turned on: page transitions and server components
  experimental: {
    payloadExtraction: false,
    viewTransition: true,
    componentIslands: true
  },

  // Development server (npm run dev), reachable through ngrok to test on a phone
  devServer: { host: 'localhost', port: 3000 } as any,

  // Production bundle: modern JavaScript, minified, no console logs
  vite: {
    server: { allowedHosts: ['.ngrok.io', '.ngrok-free.app', 'localhost'] } as any,
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      reportCompressedSize: true,
      chunkSizeWarningLimit: 500,
      minify: 'terser',
      sourcemap: false,
      terserOptions: {
        compress: {
          drop_console: !isDev,
          drop_debugger: !isDev,
          pure_funcs: !isDev ? ['console.log', 'console.info', 'console.debug'] : []
        }
      },
      rollupOptions: {
        output: {
          chunkFileNames: '_nuxt/[name]-[hash].js',
          entryFileNames: '_nuxt/[name]-[hash].js',
          assetFileNames: '_nuxt/[name]-[hash][extname]'
        },
      },
    },
    // Packages prepared in advance by the dev server, so the first page loads faster
    optimizeDeps: {
      include: [
        '@vue/devtools-core',
        '@vue/devtools-kit',
      ],
      exclude: ['@vue/devtools-api'],
    },
  },

  // Nitro: the server of the API
  nitro: {
    // Helpers of the site and templates (emails, Stripe pages) imported automatically in server/, like server/utils
    // (Controller, ResponseHelper, DatabaseHelper...). The controllers are found by modules/controllers.ts
    imports: { dirs: [resolve('./server/helpers'), resolve('./server/templates')] },
    compressPublicAssets: { gzip: true, brotli: true },
    externals: { external: ['@vue/devtools-api'] },
    // Browser cache per type of file, and admin / login / API hidden from search engines
    routeRules: {
      // Old English address (the language is now chosen on the page, same URL): sent to the home page
      '/en': { redirect: { to: '/', statusCode: 301 } },
      '/en/': { redirect: { to: '/', statusCode: 301 } },
      '/images/**': { headers: { 'Cache-Control': 'public, max-age=31536000', 'X-Content-Type-Options': 'nosniff' } },
      // MediaPipe of the video room (background effects): loaded only when an effect is chosen, then kept 30 days
      '/mediapipe/**': { headers: { 'Cache-Control': 'public, max-age=2592000', 'X-Content-Type-Options': 'nosniff' } },
      '/fonts/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } },
      '/admin/**': { ssr: true, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'X-Robots-Tag': 'noindex, nofollow' } },
      '/login/**': { ssr: true, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'X-Robots-Tag': 'noindex, nofollow' } },
      // Page of the link of a forgotten password (its address holds the token: Referrer-Policy in server/middleware/security.ts)
      '/reset-password/**': { ssr: true, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
      // Video room of a booking (its link is a secret) and the personal room /room/: never kept by a cache nor indexed
      '/room': { ssr: true, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'X-Robots-Tag': 'noindex, nofollow' } },
      '/room/**': { ssr: true, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'X-Robots-Tag': 'noindex, nofollow' } },
      // Pages of the DC tools licences (a key is typed there): never kept by a cache nor indexed
      '/licenses/**': { ssr: true, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
      '/api/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
      // Public photos sent from the admin (projects, portrait): allowed in image search, unlike the rest of the API
      '/api/upload/**': { headers: { 'X-Robots-Tag': 'all' } },
      '/': { ssr: true, headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } },
      '/pay-me': { ssr: true, headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } },
      '/legal/**': { ssr: true, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=7200' } },
      // Local pages (admin > Villes): a published change shows within 10 minutes
      '/zone-intervention/**': { ssr: true, headers: { 'Cache-Control': 'public, max-age=600, s-maxage=600' } },
      '/creation-site-internet/**': { ssr: true, headers: { 'Cache-Control': 'public, max-age=600, s-maxage=600' } }
    },
    minify: !isDev
  },

  // Every text of the site (plugins/translations, ~290 KB) is fetched by plugins/lang.ts once the page is ready: not
  // announced in the HTML (a prefetch link would download it during the first seconds, while the page loads)
  hooks: {
    'build:manifest': (manifest) => {
      for (const chunk of Object.values(manifest)) {
        if (chunk.file?.includes('translations-')) chunk.prefetch = false
      }
    },
  },

  // Sitemap, robots.txt and Pinia (cookie banner)
  modules: ['@nuxtjs/sitemap', '@nuxtjs/robots', '@pinia/nuxt'],
  // Like the DC Scaffold model. « /admin » without slash at the end: also closes /admin?... Outside production robots.txt
  // blocks every crawler automatically; it hides pages, it does not protect them
  robots: { disallow: privateRoutes.map((route) => route.replace(/\/+$/, '')) },
  // sitemap.xml: every public page (from pages/) and the date of the build, the private pages out
  // The published city pages are added by the API (/creation-site-internet/<slug>/, admin > Villes)
  sitemap: { autoLastmod: true, exclude: privateRoutes.flatMap((route) => [route, `${route}/**`]), sources: ['/api/cities/sitemap'] },

  // <head> of every page (favicon); a page change fades (style: assets/css/components/reveal.css)
  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      link: [
        // 96 px (8 KB, a multiple of 48 px as Google asks); favicon.png (512 px, 95 KB) stays for Stripe and apple-touch-icon
        { rel: 'icon', type: 'image/png', sizes: '96x96', href: '/favicon-96.png' },
        { rel: 'apple-touch-icon', href: '/favicon.png' }
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'format-detection', content: 'telephone=no' }
      ]
    },
  },

  // Values of the .env files: server only at the top, sent to the browser in "public"
  runtimeConfig: {
    // MySQL database of the API (server/utils/DatabaseHelper.js)
    db: {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      name: process.env.DB_NAME,
      user: process.env.DB_USER,
      pass: process.env.DB_PASS,
    },
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    // Signing secret of the Stripe webhook (/api/stripe/webhook): whsec_...
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
    adminName: process.env.ADMIN_NAME,
    securityAnswer: process.env.SECURITY_ANSWER,
    smtpHost: process.env.SMTP_HOST,
    smtpPort: process.env.SMTP_PORT,
    smtpSecure: process.env.SMTP_SECURE,
    smtpUser: process.env.SMTP_USER,
    smtpPass: process.env.SMTP_PASS,
    bankIban: process.env.BANK_IBAN,
    bankBic: process.env.BANK_BIC,
    // Machine translation of the admin (server/helpers/TranslateHelper.js): an email raises the free daily quota
    mymemoryEmail: process.env.MYMEMORY_EMAIL,
    // Region of an address outside France shown on the site (server/helpers/AreaHelper.js); empty: only its country
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
    // Video room of the bookings (server/helpers/RoomHelper.ts), given only to the two people of an open room:
    // STUN servers (empty: public ones) and an optional TURN relay for the networks that block a direct call
    stunUrls: process.env.STUN_URLS,
    turnUrls: process.env.TURN_URLS,
    turnUsername: process.env.TURN_USERNAME,
    turnCredential: process.env.TURN_CREDENTIAL,
    // Shared secret of the relay (coturn "static-auth-secret"): TURN accesses made per call, expiring (better than the two above)
    turnSecret: process.env.TURN_SECRET,
    // SHA-256 (hex) of the key of DC Sentinel, the weekly backup POST /api/backup (server/helpers/BackupHelper.ts); empty: backup off
    backupKeySha256: process.env.BACKUP_KEY_SHA256 || '',
    public: {
      frontendDomain: process.env.NUXT_PUBLIC_FRONTEND_DOMAIN,
    },
  },
})