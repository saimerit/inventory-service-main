import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/inventory': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/api/bookings': {
        target: 'http://localhost:8082',
        changeOrigin: true,
      },
      '/api/invoices': {
        target: 'http://localhost:8083',
        changeOrigin: true,
      },
      '/api/refunds': {
        target: 'http://localhost:8084',
        changeOrigin: true,
      },
      '/api/analytics': {
        target: 'http://localhost:8085',
        changeOrigin: true,
      },
    }
  }
})
