import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // relative asset URLs: the build works at any path
  plugins: [react()],
  server: { host: true },
})
