import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' keeps asset paths relative so the build works from any folder or host
export default defineConfig({
  plugins: [react()],
  base: './',
})
