import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';

// PNG fixture encoder independent of the comparator's decoding path.
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function pngChunk(type, content) {
  const bytes = Buffer.concat([Buffer.from(type, 'ascii'), content]);
  let crc = 0xffffffff;
  for (const value of bytes) {
    crc ^= value;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const size = Buffer.alloc(4);
  size.writeUInt32BE(content.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, bytes, check]);
}

function paneImage({width, height, divider, singlePixel = false, level = 9}) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6; // RGBA8, PNG filter none on every row
  const stride = width*4 + 1;
  const rows = Buffer.alloc(stride*height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const pixel = y*stride + 1 + x*4;
    const [r,g,b] = x < divider ? [24,42,60] : x === divider ? [54,72,90] : [84,102,120];
    rows[pixel] = r + Number(singlePixel && x === 3 && y === 4);
    rows[pixel + 1] = g;
    rows[pixel + 2] = b;
    rows[pixel + 3] = 255;
  }
  return Buffer.concat([pngSignature, pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(rows, {level})), pngChunk('IEND', Buffer.alloc(0))]);
}

const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'qa01-roundtrip-'));
const compare = fileURLToPath(new URL('./compare.py', import.meta.url));
const python = process.env.PYTHON_BIN || 'python3';
const width = 16, height = 12, divider = 8;
const coordinateSpace = 'client-physical-top-left-half-open';

function regionMetadata(w, h, x) {
  return [
    {id: 'view', role: 'viewport', rect: [0,0,x,h]},
    {id: 'divider', role: 'divider', rect: [x,0,1,h]},
    {id: 'properties', role: 'properties', rect: [x+1,0,w-x-1,h]},
  ];
}

async function make(label, {
  w=width, h=height, x=divider, level=9, singlePixel=false,
  metadata={}, omitImage=false,
} = {}) {
  const image = path.join(scratch, label+'.png');
  const json = path.join(scratch, label+'.json');
  const png = paneImage({width: w, height: h, divider: x, level, singlePixel});
  const meta = {
    schemaVersion: 1, captureKind: 'synthetic', buildHash: null,
    clientSize: [w,h], dpi: 192, displayScale: 2, uiScale: 1, devicePixelRatio: 2, browserZoom: 1,
    coordinateSpace, colorSpace: 'sRGB',
    layoutState: {workspace: 'Layout', screen: 'Layout', case: 'qa01-pane-separator'},
    regions: regionMetadata(w,h,x), ...metadata,
  };
  if (!omitImage) await fs.writeFile(image,png);
  await fs.writeFile(json,JSON.stringify(meta)+'\n');
  return {image,json,png};
}

function run(left,right,{status,code,artifact}={}) {
  const result = spawnSync(python, ['-I', compare, left.image, left.json, right.image, right.json,
    ...(artifact ? ['--diff-png', artifact] : [])], {encoding: 'utf8', timeout: 12000, maxBuffer: 1024*1024});
  assert.ifError(result.error);
  const report = JSON.parse(result.stdout);
  assert.equal(result.status,code,JSON.stringify(report)+result.stderr);
  assert.equal(report.status,status,JSON.stringify(report));
  assert.equal(report.nativeParity,'UNVERIFIED','authored fixture metadata is never a native parity result');
  return report;
}

function mustRefuse(left,right,field) {
  const report = run(left,right,{status:'UNVERIFIED',code:2});
  assert.equal(report.gates.comparable,false);
  assert.ok(report.gates.reasons.some(reason => reason.field === field), JSON.stringify(report.gates));
  return report.gates.reasons.map(reason => reason.code);
}

try {
  const original = await make('reference');
  const same = await make('same-pixels-other-encoding',{level:0});
  assert.notDeepEqual(same.png,original.png,'equal pixels intentionally live in different PNG containers');
  const equal = run(original,same,{status:'SYNTHETIC_MATCH',code:0});
  assert.equal(equal.pixel.differenceCount,0);
  assert.equal(equal.structure.differenceCount,0);

  const artifact = path.join(scratch,'one-pixel-diff.png');
  const single = run(original,await make('single-pixel',{singlePixel:true}),{
    status:'SYNTHETIC_DIFFERENT',code:1,artifact,
  });
  assert.equal(single.pixel.differenceCount,1);
  assert.deepEqual(single.pixel.maxChannelDelta,[1,0,0,0]);
  assert.deepEqual(single.pixel.bbox,[3,4,4,5]);
  assert.equal(single.structure.differenceCount,0);
  const diffImage = await fs.readFile(artifact);
  assert.deepEqual(diffImage.subarray(0,8),pngSignature);
  assert.equal(diffImage.readUInt32BE(16),width);
  assert.equal(diffImage.readUInt32BE(20),height);
  const heatCheck = spawnSync(python, ['-I', '-c',
    'import json, sys; from PIL import Image; p=Image.open(sys.argv[1]); a=p.getchannel("A"); print(json.dumps([a.getbbox(), sum(a.histogram()[1:]), p.getpixel((3,4))]))',
    artifact], {encoding:'utf8',timeout:12000});
  assert.ifError(heatCheck.error);
  assert.equal(heatCheck.status,0,heatCheck.stderr);
  assert.deepEqual(JSON.parse(heatCheck.stdout),[[3,4,4,5],1,[255,0,0,255]]);

  const shifted = run(original,await make('shifted-divider',{x:divider+1}),{
    status:'SYNTHETIC_DIFFERENT',code:1,
  });
  // The original divider column becomes viewport; the next becomes the divider.
  assert.equal(shifted.pixel.differenceCount,2*height);
  assert.deepEqual(shifted.pixel.bbox,[divider,0,divider+2,height]);
  assert.equal(shifted.structure.differenceCount,3);
  const diffFor = id => shifted.structure.differences.find(item => item.kind === 'rectangle' && item.id === id);
  assert.deepEqual(diffFor('view')?.delta,[0,0,1,0]);
  assert.deepEqual(diffFor('divider')?.delta,[1,0,0,0]);
  assert.deepEqual(diffFor('properties')?.delta,[1,0,-1,0]);

  const gates = {
    dimensions: mustRefuse(original,await make('different-client',{w:20}),'clientSize'),
    scale: mustRefuse(original,await make('different-scale',{metadata:{displayScale:1.5}}),'displayScale'),
  };
  // Deliberately simulated native/web metadata, and only in a negative test:
  // differing build IDs must block an otherwise visually equal pair.
  const namedNative = await make('mock-native',{metadata:{captureKind:'native-gui',buildHash:'6dba84d904e6'}});
  const namedWeb = await make('mock-web-wrong-build',{metadata:{captureKind:'web-browser',buildHash:'f0a9db005131'}});
  gates.build = mustRefuse(namedNative,namedWeb,'buildHash');
  gates.missingScreenshot = mustRefuse(original,await make('missing-png',{omitImage:true}),'candidate.png');
  const originalDigest = createHash('sha256').update(original.png).digest('hex');
  gates.staleScreenshot = mustRefuse(original,await make('stale-png',{
    singlePixel:true, metadata:{pngSha256:originalDigest},
  }),'candidate.pngSha256');

  console.log(JSON.stringify({status:'PASS',scope:'synthetic CLI controls only, no application parity',
    identical:{changedPixels:equal.pixel.differenceCount,structureChanges:equal.structure.differenceCount},
    onePixel:{bbox:single.pixel.bbox,maxChannelDelta:single.pixel.maxChannelDelta},
    divider:{devicePixelShift:diffFor('divider').delta[0],changedPixels:shifted.pixel.differenceCount,
      structureChanges:shifted.structure.differenceCount},
    rejectedMetadata:gates,
  }, null, 2));
} finally {
  await fs.rm(scratch,{recursive:true,force:true});
}
