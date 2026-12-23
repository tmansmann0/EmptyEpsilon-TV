// Optional local browser smoke test. See README.md for prerequisites.
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

async function smoke() {
  const { createFSR2 } = await import('/index.js')
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter) throw new Error('WebGPU unavailable. Try --swiftshader.')
  const device = await adapter.requestDevice()
  console.log('WebGPU', adapter.info?.vendor, adapter.info?.architecture)
  const errors = []
  device.addEventListener('uncapturederror', event => errors.push(event.error.message))
  device.pushErrorScope('validation')

  function inputs(width, height, W, H) {
    const usage = GPUTextureUsage
    const target = format => device.createTexture({
      size: [width, height], format, usage: usage.RENDER_ATTACHMENT | usage.TEXTURE_BINDING,
    })
    return {
      color: target('rgba16float'), motion: target('rgba16float'), depth: target('depth32float'),
      output: device.createTexture({
        size: [W, H], format: 'rgba16float',
        usage: usage.STORAGE_BINDING | usage.TEXTURE_BINDING | usage.COPY_SRC,
      }),
      near: .1, far: 700, fovY: 1.14, deltaMs: 16, jitterX: 0, jitterY: 0,
    }
  }

  function render(p, color, draw) {
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginRenderPass({
      colorAttachments: [p.color, p.motion].map((t, index) => ({
        view: t.createView(), loadOp: 'clear', storeOp: 'store', clearValue: index ? [0, 0, 0, 0] : color,
      })),
      depthStencilAttachment: {
        view: p.depth.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: .68,
      },
    })
    draw?.(pass)
    pass.end()
    device.queue.submit([encoder.finish()])
  }

  async function pixels(texture) {
    const { width, height } = texture
    const stride = Math.ceil(width * 8 / 256) * 256
    const buffer = device.createBuffer({
      size: stride * height, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    })
    const encoder = device.createCommandEncoder()
    encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: stride }, [width, height])
    device.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const data = new Float16Array(buffer.getMappedRange())
    const result = new Float32Array(width * height * 4)
    for (let y = 0; y < height; y++) {
      const row = y * stride / 2
      result.set(data.subarray(row, row + width * 4), y * width * 4)
    }
    buffer.unmap()
    buffer.destroy()
    if (result.some(v => !Number.isFinite(v))) throw new Error('Nonfinite output')
    if (result.some((v, i) => i % 4 === 3 && v !== 1)) throw new Error('Missing output pixels')
    return result
  }

  const fsr = await createFSR2(device)
  async function solid(p, color, reset = false) {
    render(p, color)
    fsr.dispatch({ ...p, reset })
    const data = await pixels(p.output)
    if (data.some((v, i) => Math.abs(v - color[i % 4]) > .016)) {
      throw new Error('HDR solid color mismatch at ' + p.output.width + 'x' + p.output.height)
    }
  }

  // A jittered, striped foreground translates three input pixels per frame
  // across a stationary pattern. Its true motion and depth are independently
  // switchable so a missing temporal input cannot pass as a spatial result.
  const module = device.createShaderModule({ code: `
    struct Frame { jitter:vec2f, frame:f32, width:f32, depth:f32, motion:f32 }
    @group(0) @binding(0) var<uniform> p:Frame;
    @vertex fn vert(@builtin(vertex_index) i:u32) -> @builtin(position) vec4f {
      return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
    }
    struct Fragment {
      @location(0) color:vec4f,
      @location(1) velocity:vec4f,
      @builtin(frag_depth) depth:f32,
    }
    @fragment fn frag(@builtin(position) pos:vec4f) -> Fragment {
      let uv = pos.xy - p.jitter;
      let x = uv.x - uv.y * .33 - 12. - p.frame * 3.;
      let foreground = x >= 0. && x < 42.;
      let stripe = fract((uv.x + uv.y * .27) * .141) < .49;
      let background = select(vec3f(.023,.046,.071), vec3f(.21,.44,.32), stripe);
      let object = select(vec3f(.69,.046,.021), vec3f(2.7,.74,.1), fract(x * .22) < .28);
      let color = select(background, object, foreground);
      let depth = select(.988, .47, foreground && p.depth > 0.);
      let velocity = select(0., -3. / p.width, foreground && p.motion > 0.);
      return Fragment(vec4f(color,1.), vec4f(velocity,0.,0.,0.), depth);
    }` })
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto', vertex: { module, entryPoint: 'vert' },
    fragment: { module, entryPoint: 'frag', targets: [{ format: 'rgba16float' }, { format: 'rgba16float' }] },
    depthStencil: { format: 'depth32float', depthCompare: 'always', depthWriteEnabled: true },
  })
  const frame = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const bind = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frame } }],
  })
  function halton(i, base) {
    let value = -.5, weight = 1
    while (i > 0) {
      weight /= base
      value += weight * (i % base)
      i = Math.floor(i / base)
    }
    return value
  }

  const odd = inputs(143, 91, 213, 133)
  async function sequence(depth = 1, motion = 1, discard = false, sharpness, earlier = sharpness) {
    for (let i = 0; i < 13; i++) {
      const jitterX = halton(i + 1, 2), jitterY = halton(i + 1, 3)
      device.queue.writeBuffer(frame, 0, new Float32Array([jitterX, jitterY, i, odd.color.width, depth, motion]))
      render(odd, [0, 0, 0, 0], pass => {
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, bind)
        pass.draw(3)
      })
      fsr.dispatch({ ...odd, jitterX, jitterY, reset: discard || i === 0, sharpness: i === 12 ? sharpness : earlier })
    }
    return pixels(odd.output)
  }

  const hdr = [.33, .5, 2.5, 1]
  const small = inputs(128, 72, 192, 108)
  await solid(small, hdr)
  await solid({ ...small, jitterX: .25, jitterY: -.21 }, hdr)
  await solid(small, [0, 0, 0, 1], true)
  await solid(odd, hdr)
  const expected = await sequence()
  for (const [label, depth, motion, discard, sharpness, earlier] of [
    ['no motion', 1, 0, false], ['flat depth', 0, 1, false],
    ['no history', 1, 1, true], ['minimum sharpening', 1, 1, false, 0],
    ['maximum sharpening', 1, 1, false, 1], ['reset and replay', 1, 1, false],
    ['restore default sharpening', 1, 1, false, .35, 1],
  ]) {
    const actual = await sequence(depth, motion, discard, sharpness, earlier)
    let changed = 0
    for (let i = 0; i < expected.length; i++) {
      if (Math.abs(expected[i] - actual[i]) > .00001) changed++
    }
    console.log(label, changed, 'changed channels')
    const identical = label === 'reset and replay' || label === 'restore default sharpening'
    if (identical ? changed !== 0 : changed < 100) {
      throw new Error('Unexpected reconstruction difference for ' + label)
    }
  }
  for (const size of [[13, 9, 24, 16], [16, 16, 16, 16], [318, 200, 854, 480], [1280, 720, 1920, 1080]]) {
    await solid(inputs(...size), [.14, .74, .8, 1])
  }
  const error = await device.popErrorScope()
  if (error) throw new Error(error.message)
  if (errors.length) throw new Error(errors.join('\n'))
  fsr.dispose()
  fsr.dispose()
  let rejected = false
  try { fsr.dispatch(small) } catch (err) { rejected = err.message === 'FSR 2 disposed' }
  if (!rejected) throw new Error('Dispatch after disposal must fail')
  device.destroy()
}

// Playwright serves only the driver and WGSL from disk. No local server or
// connection to a running game is needed. NODE_PATH can point at a tools install.
const { chromium } = createRequire(import.meta.url)('playwright')
const software = process.argv.includes('--swiftshader')
const args = software
  ? ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader']
  : []
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: [...args,'--mute-audio'] })
try {
  const page = await browser.newPage()
  page.on('console', msg => console.log(msg.text()))
  await page.route('http://localhost/**', async route => {
    const file = new URL(route.request().url()).pathname
    if (file === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>FSR 2</title>' })
    if (!/^\/[a-z]+\.(js|wgsl)$/.test(file)) return route.fulfill({ status: 404 })
    const path = new URL('../../client/space/fsr2' + file, import.meta.url)
    const contentType = file.endsWith('.js') ? 'text/javascript' : 'text/plain'
    await route.fulfill({ contentType, body: await readFile(path) })
  })
  await page.goto('http://localhost/')
  await page.evaluate(smoke)
  console.log('FSR 2 smoke test passed')
} finally {
  await browser.close()
}
