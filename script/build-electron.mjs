import { build } from "esbuild"
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs"
import { dirname, resolve } from "node:path"

function readEnvTitle() {
  for (const envFile of [".env.production", ".env"]) {
    const abs = resolve(process.cwd(), envFile)
    if (!existsSync(abs)) continue
    const lines = readFileSync(abs, "utf8").split(/\r?\n/)
    for (const line of lines) {
      const m = line.match(/^\s*VITE_APP_TITLE\s*=\s*(.+?)\s*$/)
      if (m && m[1]) return m[1].replace(/^["']|["']$/g, "")
    }
  }
  return process.env.VITE_APP_TITLE || "KND PSKX"
}

async function run() {
  const entry = resolve(process.cwd(), "script/index.ts")
  const outfile = resolve(process.cwd(), "dist/index.js")
  mkdirSync(dirname(outfile), { recursive: true })

  const appTitle = readEnvTitle()

  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: "node",
    target: "node20",
    format: "cjs",
    minify: true,
    sourcemap: false,
    external: ["electron", "@electron/remote", "electron-log", "iconv-lite", "dayjs"],
    define: {
      "process.env.VITE_APP_TITLE": JSON.stringify(appTitle)
    },
    logLevel: "info"
  })

  const bytes = statSync(outfile).size
  console.log(`[build-electron] Generated ${outfile} (${(bytes / 1024).toFixed(1)} KB)`)
}

run().catch((err) => {
  console.error("[build-electron] Failed:", err)
  process.exit(1)
})
