import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// O front (Vite) roda na porta 5173 e repassa /api para o servidor Express (porta 3001).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
  },
})
