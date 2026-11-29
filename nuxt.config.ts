export default defineNuxtConfig({
  compatibilityDate: '2026-11-28',
  // Dashboard autentikasi murni klien: state tidak perlu dibagikan antar-request SSR.
  ssr: false,
  app: {
    head: {
      script: [{
        innerHTML: "try{document.documentElement.dataset.theme=localStorage.getItem('dash-theme')==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}",
      }],
    },
  },
  nitro: {
    preset: 'cloudflare_pages',
  },
  // SPA shell harus selalu segar agar update langsung terlihat tanpa hard refresh.
  routeRules: {
    '/**': {
      headers: {
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
        'x-frame-options': 'DENY',
      },
    },
    '/': { headers: { 'cache-control': 'no-cache, must-revalidate' } },
  },
  css: ['~/assets/main.css'],
  // Remotion punya tsconfig sendiri; Hindari bentrok JSX Vue vs React di typecheck root.
  typescript: {
    tsConfig: {exclude: ['../remotion/**']},
  },
  runtimeConfig: {
    githubToken: '',
    githubRepo: process.env.NUXT_GITHUB_REPO || 'Mighty-Nievl/vibe-coding-video-render',
    githubWorkflow: process.env.NUXT_GITHUB_WORKFLOW || 'render-remotion.yml',
    dashKey: '',
    uploadToken: '',
  },
})
