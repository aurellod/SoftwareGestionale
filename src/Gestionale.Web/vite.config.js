import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In sviluppo le chiamate a /api vanno all'API ASP.NET in locale
    proxy: {
      '/api': 'http://localhost:5165',
    },
  },
})
