import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      'activity.vidyagyan.in'
    ],
    proxy: {
      '/api': {
        target: 'http://localhost:5501',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:5501',
        changeOrigin: true
      }
    }
  }
})