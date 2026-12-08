import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',   // Expose to all network interfaces (LAN access from phones)
    port: 5173,
    proxy: {
      // Forward all /api requests to the FastAPI backend
      '/api': {
        target: 'http://127.0.0.1:9000',
        changeOrigin: true,
        secure: false,
      },
      // Forward WebSocket connections to the FastAPI backend
      '/ws': {
        target: 'ws://127.0.0.1:9000',
        ws: true,
        changeOrigin: true,
        secure: false,
      },
    },
  },
})

