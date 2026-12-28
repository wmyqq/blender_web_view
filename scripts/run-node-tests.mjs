import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export async function collectTestFiles(root = repoRoot) {
  const roots = ['test', 'qa']
  const files = []
  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true })
    entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.isFile() && entry.name.endsWith('.test.mjs')) files.push(path.relative(root, full))
    }
  }
  for (const relative of roots) {
    const dir = path.join(root, relative)
    try { await walk(dir) } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }
  return files.sort((a, b) => a.localeCompare(b, 'en'))
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const files = await collectTestFiles()
  if (!files.length) { console.error('No *.test.mjs files found under test/ or qa/'); process.exit(1) }
  const result = spawnSync(process.execPath, ['--test', ...process.argv.slice(2), ...files], { stdio: 'inherit' })
  process.exitCode = result.status ?? 1
}
