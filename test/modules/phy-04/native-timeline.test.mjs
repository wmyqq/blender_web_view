import assert from 'node:assert/strict'
import {execFile as execFileCb} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {compileScript, parse} from '@vue/compiler-sfc'
import {Object3D, Scene} from 'three'
import {createRenderer, nextTick} from 'vue'
import {applyWorldPose, createPhysicsPlayback} from '../../../src/modules/phy-04/playback.mjs'

const runFile = promisify(execFileCb)
const root = fileURLToPath(new URL('../../../', import.meta.url))
const fixture = fileURLToPath(new URL('../phy-03/native-drop-fixture.py', import.meta.url))
const service = fileURLToPath(new URL('./native-pose-service.py', import.meta.url))
const blender = process.env.BLENDER_BIN || 'blender'
const python = process.env.PYTHON_BIN || 'python3'
const run = (executable, args) => runFile(executable, args, {cwd: root, encoding: 'utf8', timeout: 25000})
const BODY = 'ScheduledDrop'
const GROUND = 'ScheduledGround'
const doc = {
  sourceId: 'native-drop', documentRevision: 1, parameterIdentity: 'trusted-native-fixture',
  startFrame: 7, endFrame: 48, fps: 24, objectIds: [BODY, GROUND]
}

async function runFixture(mode, file) {
  const args = ['--background', '--factory-startup', '--disable-autoexec', '-t', '2', '--python-exit-code', '17']
  if (mode !== 'setup') args.push(file)
  args.push('--python', fixture, '--', mode)
  if (mode === 'setup') args.push(file)
  const {stdout} = await run(blender, args)
  const result = stdout.split('\n').find(line => line.startsWith('PHY03_TEST_FIXTURE '))
  assert.ok(result, stdout)
  return JSON.parse(result.slice('PHY03_TEST_FIXTURE '.length))
}

function element(tag, text = '') { return {tag, text, props: {}, children: [], parent: null} }

function remove(node) {
  if (node.parent) {
    const {children} = node.parent
    const i = children.indexOf(node)
    if (i !== -1) children.splice(i, 1)
    node.parent = null
  }
}

const host = createRenderer({
  createElement: tag => element(tag),
  createText: text => element('#text', text),
  createComment: text => element('#comment', text),
  insert(node, parent, anchor = null) {
    if (node === anchor) return
    remove(node)
    const i = anchor ? parent.children.indexOf(anchor) : parent.children.length
    assert.ok(i >= 0)
    parent.children.splice(i, 0, node)
    node.parent = parent
  },
  remove,
  setText(node, text) { node.text = text },
  setElementText(node, text) {
    node.text = text
    for (const child of node.children) child.parent = null
    node.children = []
  },
  patchProp(node, key, old, value) { node.props[key] = value },
  parentNode: node => node.parent,
  nextSibling(node) {
    if (!node.parent) return null
    return node.parent.children[node.parent.children.indexOf(node) + 1] ?? null
  },
  insertStaticContent(content, parent, anchor = null) {
    const node = element('#static', content)
    const i = anchor ? parent.children.indexOf(anchor) : parent.children.length
    assert.ok(i >= 0)
    parent.children.splice(i, 0, node)
    node.parent = parent
    return [node, node]
  }
})

function find(node, id) {
  if (node.props['data-testid'] === id) return node
  for (const child of node.children) {
    const match = find(child, id)
    if (match) return match
  }
  return null
}

function displayText(node) {
  assert.ok(node, 'Expected a timeline DOM test id')
  if (node.tag === '#comment') return ''
  return node.text + node.children.map(displayText).join('')
}

function displayFrame(tree, category, frame) {
  const node = find(tree, 'physics-' + category + '-frame')
  const label = displayText(node)
  assert.equal(node.props['data-frame'], frame)
  assert.match(label, new RegExp('(^|[^0-9])' + frame + '($|[^0-9])'))
}

async function component() {
  // Run the real SFC against Vue's in-memory renderer. No CDP/simulated DOM
  // events or SSR substitution; the mounted component receives live results.
  const url = new URL('../../../src/modules/phy-04/PhysicsTimeline.vue', import.meta.url)
  const source = await readFile(url, 'utf8')
  const parsed = parse(source, {filename: fileURLToPath(url)})
  assert.deepEqual(parsed.errors, [])
  const {content} = compileScript(parsed.descriptor, {
    id: 'phy04-native-test-host',
    inlineTemplate: true,
    templateOptions: {compilerOptions: {hoistStatic: false}}
  })
  const code = content.replace(/from\s+(['"])vue\1/g, () => 'from ' + JSON.stringify(import.meta.resolve('vue')))
  return (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))).default
}

function compareWorld(scene, objects, expectedRows) {
  scene.updateMatrixWorld(true)
  for (const [id, obj] of objects) {
    const matrix = obj.matrixWorld.elements
    const rows = expectedRows[id]
    assert.ok(rows, id)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      assert.ok(Math.abs(matrix[c * 4 + r] - rows[r][c]) < 1e-5,
        `${id} matrix[${r}][${c}]: ${matrix[c * 4 + r]} != ${rows[r][c]}`)
    }
  }
}

test('PHY-04 mounted Vue timeline and isolated Three preview agree with live PHY-03 Blender matrices', {timeout: 100000}, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'phy04-native-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  const file = join(dir, 'drop.blend')
  const sourceAuthored = await runFixture('setup', file)
  const sourceBytes = await readFile(file)
  const independent = await runFixture('direct', file)
  const player = createPhysicsPlayback({
    async requestFrame(request) {
      const {stdout} = await run(python, ['-B', service, blender, file, JSON.stringify(request)])
      return JSON.parse(stdout)
    }
  })
  player.setDocument(doc)

  const preview = new Scene()
  const objects = new Map([[BODY, new Object3D()], [GROUND, new Object3D()]])
  for (const object of objects.values()) preview.add(object)
  let shown = null
  const stop = player.subscribe(({evaluatedFrame, matrices}) => {
    if (evaluatedFrame === null || evaluatedFrame === shown) return
    applyWorldPose(preview, objects, matrices)
    shown = evaluatedFrame
  })
  const tree = element('mount')
  const app = host.createApp(await component(), {timeline: player})
  app.mount(tree)
  t.after(() => { app.unmount(); stop(); player.dispose() })

  const requestFromSlider = frame => find(tree, 'physics-frame-slider').props.onInput({currentTarget: {valueAsNumber: frame}})
  const first = requestFromSlider(18)
  await nextTick()
  displayFrame(tree, 'requested', 18)
  assert.equal(shown, null)
  assert.ok(!/(^|[^0-9])18($|[^0-9])/.test(displayText(find(tree, 'physics-actual-frame'))))
  await first
  await nextTick()
  assert.equal(shown, 18)
  displayFrame(tree, 'actual', 18)
  compareWorld(preview, objects, independent.rows['18'])

  const second = requestFromSlider(48)
  await nextTick()
  displayFrame(tree, 'requested', 48)
  displayFrame(tree, 'actual', 18)
  compareWorld(preview, objects, independent.rows['18'])
  await second
  await nextTick()
  assert.equal(shown, 48)
  displayFrame(tree, 'actual', 48)
  compareWorld(preview, objects, independent.rows['48'])
  assert.ok(objects.get(BODY).matrixWorld.elements[14] < independent.rows['18'][BODY][2][3])
  assert.deepEqual(await readFile(file), sourceBytes)
  assert.deepEqual(sourceAuthored.authored, independent.authored)
  t.diagnostic(`Vue actual=18 then 48; both Three world poses match independently sampled Blender ${independent.blender.version}`)
})
