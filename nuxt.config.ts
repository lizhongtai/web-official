export default defineNuxtConfig({
  compatibilityDate: '2025-05-01',
  devtools: { enabled: false },
  ssr: true,
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'https://api.grettway.com',
      siteBase: process.env.NUXT_PUBLIC_SITE_BASE || 'https://www.grettway.com'
    }
  },
  css: [
    '~/assets/css/fonts.css',
    '~/assets/css/tokens.css',
    '~/assets/css/base.css'
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: 'G课代表 · 把课外教学，写成一本好翻的手账',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'G课代表是为课外教师、家长与学生打造的排课与教学管理小程序：排课零冲突、扫码签到消课、作业批改、请假审批、课后反馈与学员档案，全部装进一本手账。' },
        { name: 'theme-color', content: '#fbf6ea' }
      ],
      link: [{ rel: 'icon', type: 'image/png', href: '/brand/logo.png' }]
    }
  },
  vite: {
    build: { chunkSizeWarningLimit: 1600 }
  },
  telemetry: false
})
