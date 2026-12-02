import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3001'
  const siloTarget = env.VITE_SILO_PROXY_TARGET || 'http://127.0.0.1:9022'
  return {
    base: env.VITE_DEPLOY_TARGET === 'pages' ? '/Teploizolyatsiya-frontend/' : '/',
    plugins: [react()],
    server: {
      port: mode === 'indexes' ? 5180 : 5176,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/silo': { target: siloTarget, changeOrigin: true, rewrite: (path: string) => path.replace(/^\/silo/, '') },
        '/insulation-materials-assets': { target: apiTarget, changeOrigin: true },
      },
    },
  }
})
