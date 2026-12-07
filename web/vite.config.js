import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/',
    plugins: [react(), tailwindcss()],
    server: {
      port: 5174,
      proxy: { '/api': env.VITE_DEV_PROXY || 'http://localhost:5000', '/uploads': env.VITE_DEV_PROXY || 'http://localhost:5000' },
    },
  }
})
