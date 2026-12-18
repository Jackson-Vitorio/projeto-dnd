import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

const appRoot = resolve(import.meta.dirname, '..')
const sourceData = resolve(appRoot, '..', '5etools-src-translation-main', 'data')
const destinationData = resolve(appRoot, 'public', 'data')

try {
  await stat(sourceData)
} catch {
  throw new Error(`Diretório de dados não encontrado: ${sourceData}`)
}

await rm(destinationData, { recursive: true, force: true })
await mkdir(dirname(destinationData), { recursive: true })
await cp(sourceData, destinationData, { recursive: true })

const files = await readdir(destinationData)
console.log(`Dados sincronizados: ${files.length} entradas em public/data`)
