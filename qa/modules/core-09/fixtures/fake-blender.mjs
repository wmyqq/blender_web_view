#!/usr/bin/env node
// Test worker. It writes deliberately synthetic checkpoint files, never real .blend data.
import {createInterface} from 'node:readline'
import {appendFileSync, existsSync, readFileSync, unlinkSync, writeFileSync} from 'node:fs'
import path from 'node:path'

const control = process.env.MODELER_FAKE_CONTROL
const nonce = process.env.MODELER_RPC_NONCE
if (!control || !nonce && process.env.MODELER_FAKE_LEGACY !== '1') process.exit(71)
const record = (event, data = {}) => appendFileSync(path.join(control,'events.jsonl'),
  JSON.stringify({event,pid:process.pid,...data})+'\n')
const jsonAscii = (value) => JSON.stringify(value).replace(/[^\x00-\x7f]/g,
  unit => '\\u' + unit.charCodeAt(0).toString(16).padStart(4,'0'))
const head = nonce ? `\n\x1e@@BLENDER_WEB@@${nonce}:` : '@@BLENDER_WEB@@'
function write(body, callback) {
  const wire = nonce ? `${head}${body.length}:${body}\x1f\n` : `${head}${body}\n`
  process.stdout.write(wire, callback)
}
const reply = (value, callback) => write(jsonAscii(value),callback)
const ok = (id, payload) => reply({id,ok:true,payload})
const fail = (id, error) => reply({id,ok:false,error})
let x = 0
const snapshot = (name = 'Cube') => ({mesh:{name,vertices:[[x,0,0]],count:[1,0,0]},fixturePid:process.pid})
function save(file) { writeFileSync(file,`BLENDER-v432${JSON.stringify({x})}`) }
function load(file) { x = JSON.parse(readFileSync(file,'utf8').slice('BLENDER-v432'.length)).x }
function take(name) {
  try { unlinkSync(path.join(control,name)); return true }
  catch (error) { if(error.code==='ENOENT')return false; throw error }
}
record('spawn',{nonce:!!nonce})
process.stdout.on('error', () => {})
reply({ready:true})

const io = createInterface({input:process.stdin,crlfDelay:Infinity})
io.on('line', (line) => {
  const cmd = JSON.parse(line)
  const {op,id,object} = cmd
  const fault = cmd.data?.fault
  record('command',{id,op,object,path:cmd.path,output:cmd.output,fault})
  if (op==='read') return ok(id,snapshot(object))
  if (op==='save') return void (save(cmd.output), ok(id,snapshot()))
  if (op==='load') {
    if(take('exit-next-load')){ record('load-aborted',{id}); process.exit(72) }
    load(cmd.path)
    return ok(id,snapshot(object))
  }
  if (op!=='move') return fail(id,'unexpected fake worker operation')
  x += cmd.data?.delta?.[0] ?? 1
  save(cmd.output)
  if (fault==='422') return fail(id,'测试中的原生422')
  if (fault==='bad-frame') return write('{')
  if (fault==='late') {
    // Continue the original operation only after the client retires this worker and removes its first output.
    const poll = setInterval(() => {
      if (!existsSync(path.join(control,`release-${process.pid}`))) return
      clearInterval(poll)
      save(cmd.output)
      record('late-write',{id,output:cmd.output})
      record('late-reply',{id})
      reply({id,ok:true,payload:snapshot(object)})
      // Hold the old process open while the test independently observes the recreated file.
      const exitPoll = setInterval(() => {
        if (!existsSync(path.join(control,`exit-${process.pid}`))) return
        clearInterval(exitPoll)
        record('will-exit')
        process.exit(0)
      },10)
    },10)
    return
  }
  ok(id,snapshot(object))
})
