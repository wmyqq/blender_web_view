// Node --import hook for this isolated test only. Not imported by product code.
import {createRequire,syncBuiltinESMExports} from 'node:module'
import {appendFileSync,existsSync,unlinkSync,writeFileSync} from 'node:fs'
import path from 'node:path'

const control = process.env.MODELER_FAKE_CONTROL
if (!control || path.basename(process.env.BLENDER_BIN||'')!=='fake-blender.mjs') {
  throw Error('Lifecycle fault injection requires the fixture executable and private test directory.')
}
const at = (name) => path.join(control,name)
const log = (event,pid,extra={}) => appendFileSync(at('events.jsonl'), JSON.stringify({event,pid,...extra})+'\n')
const take = (name) => {
  try { unlinkSync(at(name)); return true }
  catch (error) { if (error.code!=='ENOENT') throw error; return false }
}
const originalTimeout = globalThis.setTimeout
globalThis.setTimeout = (fn, ms, ...args) => originalTimeout(fn, ms===25000 && take('short-next-rpc') ? 450 : ms, ...args)

const processes = createRequire(import.meta.url)('node:child_process')
const originalSpawn = processes.spawn
processes.spawn = (command, ...args) => {
  if (command!==process.env.BLENDER_BIN) return originalSpawn(command,...args)
  const child = originalSpawn(process.execPath,[command,...args[0]],...args.slice(1))
  const kill = child.kill.bind(child)
  child.kill = (signal) => {
    if (!existsSync(at(`hold-${child.pid}`))) return kill(signal)
    log('hold-kill',child.pid,{signal})
    return true
  }
  child.once('close', () => { writeFileSync(at(`closed-${child.pid}`),'closed') })
  const write = child.stdin.write.bind(child.stdin)
  child.stdin.write = (chunk,...options) => {
    if (!take('inject-next-epipe')) return write(chunk,...options)
    const cmd = JSON.parse(String(chunk))
    log('epipe',child.pid,{op:cmd.op,id:cmd.id})
    const error = Object.assign(new Error('fixture EPIPE'),{code:'EPIPE'})
    const callback = options.find(arg=>typeof arg==='function')
    // Writable implementations can report failures by callback or by an error event.
    queueMicrotask(()=>callback ? callback(error) : child.stdin.emit('error',error))
    return false
  }
  return child
}
syncBuiltinESMExports()
