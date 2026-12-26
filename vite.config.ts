import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// `npm run build`  one self-contained dist/index.html that opens from a folder or a pen drive
// `npm run pages`  the hosted copy in docs/, in a few files so a phone can load them side by side
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: mode === "pages" ? [react()] : [react(), viteSingleFile()],
  build: {
    target: "es2022", chunkSizeWarningLimit: 1e5, assetsInlineLimit: 1e8,
    ...(mode === "pages" && { outDir: "docs", modulePreload: { polyfill: false }, rollupOptions: { output: { manualChunks: (id: string) => (id.includes("vault.json") ? "vault" : id.includes("/three/") ? "three" : undefined), entryFileNames: "assets/site.js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" } } }),
  },
}))
