import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { openAiDecisions } from './server/openai.mjs'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    plugins: [
      react(),
      tailwind(),
      openAiDecisions(env.OPENAI_API_KEY, env.OPENAI_MODEL || 'gpt-4.1-mini'),
    ],
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
  }
})
