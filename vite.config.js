import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' keeps asset paths relative so the build works from any folder or host
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        docs: 'docs.html',
        faq: 'faq.html',
        risk: 'risk.html',
        terms: 'terms.html',
        privacy: 'privacy.html',
        admin: 'admin.html',
      },
    },
  },
})
