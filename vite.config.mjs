import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'
export default defineConfig({build:{rollupOptions:{input:{main:fileURLToPath(new URL('./index.html',import.meta.url)),patterns:fileURLToPath(new URL('./patterns.html',import.meta.url)),studio:fileURLToPath(new URL('./studio.html',import.meta.url)),idle:fileURLToPath(new URL('./idle.html',import.meta.url))}}}})
