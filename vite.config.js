import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'fs'
import path from 'path'

// Small plugin: after Vite writes the bundle, copy dist/index.html to
// dist/404.html so GitHub Pages serves the SPA shell for unknown paths.
// The service worker's navigation fallback handles in-app navigations once
// installed; this covers first-load deep links before the SW registers.
function gh404Fallback() {
  return {
    name: 'gh-pages-404-fallback',
    apply: 'build',
    closeBundle() {
      const src = path.resolve('dist/index.html')
      const dst = path.resolve('dist/404.html')
      if (fs.existsSync(src)) fs.copyFileSync(src, dst)
    },
  }
}

export default defineConfig(() => {
  // Token is only used by the local dev proxy — it is never sent to the browser.
  // In production the Cloudflare Worker holds the token as a secret.
  let apiToken = process.env.VITE_API_TOKEN
  if (!apiToken) {
    try {
      apiToken = fs.readFileSync('token.txt', 'utf-8').trim()
    } catch {
      console.warn('[food-waste] No token found. Create token.txt or set VITE_API_TOKEN.')
    }
  }

  // In production the frontend calls the Cloudflare Worker URL.
  // Set VITE_API_URL as a GitHub secret so the workflow bakes the right URL into the bundle.
  const apiUrl = process.env.VITE_API_URL || '/api/food-waste'

  return {
    plugins: [
      svelte(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.js',
        registerType: 'prompt',
        injectRegister: false, // we register manually in main.js
        // Emit crossorigin="use-credentials" on <link rel="manifest">. Required
        // behind Cloudflare Access: without it Chrome fetches the manifest with
        // credentials omitted, Access returns the Google login HTML, manifest
        // parse fails silently, and Chrome downgrades install to a shortcut.
        useCredentials: true,
        manifest: {
          id: '/',
          scope: '/',
          start_url: '/',
          name: 'Fødevarespild',
          short_name: 'Fødespild',
          description: 'Salling Group fødevarespild-tilbud',
          lang: 'da',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#2563eb',
          background_color: '#f0f4f8',
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webp}'],
        },
        devOptions: {
          enabled: false, // avoid SW in dev; test with `npm run build && npm run preview`
        },
      }),
      gh404Fallback(),
    ],
    base: '/',
    define: {
      // URL the browser will call. In dev this is the local proxy path; in prod it is the CF Worker URL.
      __API_URL__: JSON.stringify(apiUrl),
    },
    server: {
      proxy: {
        // Proxy /api/food-waste → Salling API, injecting the auth header server-side.
        // This avoids both the CORS restriction and sending the token to the browser.
        '/api/food-waste': {
          target: 'https://api.sallinggroup.com',
          changeOrigin: true,
          rewrite: () => '/v1/food-waste/6ba6a678-77c9-4368-910f-b65c421ae59a',
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (apiToken) proxyReq.setHeader('Authorization', `Bearer ${apiToken}`)
            })
          },
        },
      },
    },
  }
})
