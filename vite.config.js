import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // open: true makes Vite launch the default browser when the dev server starts,
  // so Visual Studio's Start/F5 (which runs `npm run dev`) reliably opens the app.
  server: { port: 5178, open: true },
})
