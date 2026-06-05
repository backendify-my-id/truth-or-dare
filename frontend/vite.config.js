import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    host: true,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'https://specifically-arabic-loaded-reno.trycloudflare.com/',
        // target: 'http://192.168.1.200:3000',
        changeOrigin: true
      },
    }
  }
})
