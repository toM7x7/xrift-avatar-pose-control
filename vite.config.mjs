import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'
// Outputs hold tens of thousands of files. Watching them leaves the dev server unable to answer.
export default defineConfig({server:{watch:{ignored:['**/artifacts/**','**/local-assets/**']}},build:{rollupOptions:{input:{main:fileURLToPath(new URL('./index.html',import.meta.url)),patterns:fileURLToPath(new URL('./patterns.html',import.meta.url)),studio:fileURLToPath(new URL('./studio.html',import.meta.url)),idle:fileURLToPath(new URL('./idle.html',import.meta.url))}}}})
