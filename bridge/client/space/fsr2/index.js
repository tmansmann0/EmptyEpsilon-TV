// WebGPU host for the FSR 2.3.3 shaders from sp-fidelity 0.3.5. See
// LICENSE.txt and bridge/tools/fsr2/README.md for sources and adaptations.
const passes = ['luminance', 'reconstruct', 'clip', 'lock', 'accumulate', 'rcas']

async function compile(device, name) {
  const response = await fetch(new URL('./' + name + '.wgsl', import.meta.url))
  if (!response.ok) throw new Error('FSR 2 ' + name + ' shader unavailable (' + response.status + ')')
  const label = 'FSR 2 ' + name
  const module = device.createShaderModule({ label, code: await response.text() })
  const pipeline = await device.createComputePipelineAsync({
    label, layout: 'auto', compute: { module, entryPoint: 'CS' },
  })
  return [name, pipeline]
}

function validate({ color, depth, motion, output, near, far, fovY, jitterX, jitterY, deltaMs }, limits) {
  const { width, height } = color
  for (const t of [color, depth, motion, output]) {
    const usage = t === output ? GPUTextureUsage.STORAGE_BINDING : GPUTextureUsage.TEXTURE_BINDING
    if (t.dimension !== '2d' || t.sampleCount !== 1 || t.depthOrArrayLayers !== 1 || !(t.usage & usage)) {
      throw new Error('FSR 2 needs single-sample 2D texture inputs and a writable storage output')
    }
    if (t !== output && (t.width !== width || t.height !== height)) {
      throw new RangeError('FSR 2 input color, depth and motion sizes must match')
    }
  }
  if (color.format !== 'rgba16float' || output.format !== 'rgba16float' || motion.format !== 'rgba16float' ||
      depth.format !== 'depth32float' || color === output || motion === output) {
    throw new Error('FSR 2 needs rgba16float color, motion and separate output, plus depth32float depth')
  }
  if (width > output.width || height > output.height ||
      output.width * output.height * 4 > Math.min(limits.maxStorageBufferBindingSize, limits.maxBufferSize)) {
    throw new RangeError('Unsupported FSR 2 render or display resolution')
  }
  if (![near, far, fovY, jitterX, jitterY, deltaMs].every(Number.isFinite) ||
      !(far > near && near > 0 && fovY > 0 && fovY < Math.PI)) {
    throw new RangeError('FSR 2 needs finite camera parameters and a vertical FOV in radians')
  }
}

// cbFSR2 in ffx_fsr2_callbacks. Positive screen Y is down. Motion is already
// normalized (previous UV minus current UV) and excludes camera jitter.
function constants(words, { color, output, near, far, fovY, jitterX, jitterY, deltaMs }, frame) {
  const { width: w, height: h } = color
  const { width: W, height: H } = output
  const tanY = Math.tan(fovY * .5)
  const tanX = tanY * w / h
  const q = far / (far - near)
  new Int32Array(words.buffer).set([
    w, h, w, h, W, H, w, h, Math.max(1, w >> 5), Math.max(1, h >> 5), 4, frame,
  ])
  words.set([
    q, -near * q, tanX, tanY,                 // standard, finite depth
    jitterX, jitterY, 1, 1,                   // jitter in input pixels, motion scale
    w / W, h / H, 0, 0,                       // scale and jitter cancellation
    1, 1, tanX, Math.floor(8 * (W / w) ** 2), // current/previous pre-exposure, FOV, phase count
    Math.max(0, Math.min(1, deltaMs / 1000)), 0, 1, 0,
  ], 12)
}

function allocate(device, pipelines, color, output) {
  const { width: w, height: h } = color
  const { width: W, height: H } = output
  const owned = []
  function dispose() {
    for (const resource of owned) resource.destroy()
    owned.length = 0
  }
  function texture(label, width, height, format, history = false) {
    const usage = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING |
      (history ? GPUTextureUsage.RENDER_ATTACHMENT : 0)
    const image = device.createTexture({ label: 'FSR 2 ' + label, size: [width, height], format, usage })
    owned.push(image)
    return image.createView()
  }
  function buffer(label, size, type) {
    const buffer = device.createBuffer({ label: 'FSR 2 ' + label, size, usage: GPUBufferUsage.COPY_DST | type })
    owned.push(buffer)
    return { buffer }
  }

  try {
    const cb = buffer('frame', 128, GPUBufferUsage.UNIFORM)
    const spd = buffer('SPD', 32, GPUBufferUsage.UNIFORM)
    const rcas = buffer('RCAS', 16, GPUBufferUsage.UNIFORM)
    const tilesX = Math.ceil(w / 64)
    const tilesY = Math.ceil(h / 64)
    device.queue.writeBuffer(spd.buffer, 0, new Uint32Array([5, tilesX * tilesY, 0, 0, w, h, 0, 0]))
    let previousSharpness
    const linear = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
    // Fresh WebGPU textures read as zero. Exposure() interprets zero as one.
    // The same texel supplies empty reactive and transparency masks.
    const zero = texture('default masks and exposure', 1, 1, 'rgba8unorm')
    const luma = texture('SPD mip 4', Math.max(1, w >> 5), Math.max(1, h >> 5), 'rgba16float')
    const previousDepth = buffer('reconstructed depth', w * h * 4, GPUBufferUsage.STORAGE)
    const newLocks = buffer('new locks', W * H * 4, GPUBufferUsage.STORAGE)
    const dilatedDepth = texture('dilated depth', w, h, 'r32float')
    const lockInput = texture('lock luma', w, h, 'r32float')
    const prepared = texture('prepared input', w, h, 'rgba16float')
    const masks = texture('dilated masks', w, h, 'rgba8unorm')
    const history = [0, 1].map(i => ({
      motion: texture('motion ' + i, w, h, 'rgba16float', true),
      color: texture('color ' + i, W, H, 'rgba16float', true),
      lock: texture('lock ' + i, W, H, 'rgba16float', true),
      luma: texture('luma ' + i, W, H, 'rgba8unorm', true),
    }))

    // FFX register classes t/u/b/s begin at 0/64/128/192. The bind groups
    // for the two history directions persist while the input views do.
    function bind(name, resources) {
      const entries = Object.entries({ ...resources, 128: cb }).map(([slot, resource]) =>
        ({ binding: Number(slot), resource }))
      return device.createBindGroup({ label: 'FSR 2 ' + name,
        layout: pipelines[name].getBindGroupLayout(0), entries })
    }
    function groups(inputs, index) {
      const prev = history[1 - index]
      const curr = history[index]
      const image = inputs.color.createView({ mipLevelCount: 1 })
      const depth = inputs.depth.createView({ mipLevelCount: 1, aspect: 'depth-only' })
      const motion = inputs.motion.createView({ mipLevelCount: 1 })
      const target = inputs.output.createView({ mipLevelCount: 1 })
      return {
        luminance: bind('luminance', { 0: image, 65: luma, 129: spd, 193: linear }),
        reconstruct: bind('reconstruct', {
          0: motion, 1: depth, 2: image, 3: zero,
          64: previousDepth, 65: curr.motion, 66: dilatedDepth, 67: lockInput,
        }),
        clip: bind('clip', {
          0: previousDepth, 1: curr.motion, 2: dilatedDepth, 3: zero, 4: zero, 5: prev.motion,
          6: motion, 7: image, 9: zero, 64: masks, 65: prepared, 193: linear,
        }),
        lock: bind('lock', { 0: lockInput, 64: newLocks, 65: previousDepth }),
        accumulate: bind('accumulate', {
          0: zero, 1: masks, 2: curr.motion, 3: prev.color, 4: prev.lock, 5: prepared,
          8: luma, 10: prev.luma, 64: curr.color, 65: curr.lock, 67: newLocks, 68: curr.luma, 193: linear,
        }),
        rcas: bind('rcas', { 0: zero, 1: curr.color, 64: target, 129: rcas }),
      }
    }
    const inputs = new Array(2)
    const bindings = new Array(2)
    const words = new Float32Array(32)
    let frame = 0

    function dispatch(params) {
      // RCAS runs after accumulation. Changing its gain preserves history.
      const sharpness=Number.isFinite(params.sharpness)?Math.max(0,Math.min(1,params.sharpness)):.35
      if (sharpness!==previousSharpness) {
        device.queue.writeBuffer(rcas.buffer,0,new Float32Array([2 ** (2 * sharpness - 2),0,0,0]))
        previousSharpness=sharpness
      }
      const encoder = device.createCommandEncoder({ label: 'FSR 2' })
      if (params.reset && frame > 0) {
        // Every texel in the write side is replaced. Clear only the read side.
        const prev = history[1]
        for (const views of [[prev.motion], [prev.color, prev.lock, prev.luma]]) {
          encoder.beginRenderPass({ label: 'FSR 2 reset', colorAttachments: views.map(view =>
            ({ view, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] })) }).end()
        }
        frame = 0
      }
      const index = frame % 2
      const external = [params.color, params.depth, params.motion, params.output]
      if (external.some((t, i) => t !== inputs[index]?.[i])) {
        bindings[index] = groups(params, index)
        inputs[index] = external
      }
      constants(words, params, frame)
      device.queue.writeBuffer(cb.buffer, 0, words)
      const pass = encoder.beginComputePass({ label: 'FSR 2' })
      for (const name of passes) {
        pass.setPipeline(pipelines[name])
        pass.setBindGroup(0, bindings[index][name])
        if (name === 'luminance') pass.dispatchWorkgroups(tilesX, tilesY)
        else if (name === 'rcas') pass.dispatchWorkgroups(Math.ceil(W / 16), Math.ceil(H / 16))
        else if (name === 'accumulate') pass.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8))
        else pass.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8))
      }
      pass.end()
      device.queue.submit([encoder.finish()])
      frame++
    }
    return { dispatch, dispose, matches: (src, dst) =>
      src.width === w && src.height === h && dst.width === W && dst.height === H }
  } catch (error) {
    dispose()
    throw error
  }
}

export async function createFSR2(device) {
  const limits = device?.limits
  if (!limits || limits.maxComputeInvocationsPerWorkgroup < 256 || limits.maxComputeWorkgroupSizeX < 256 ||
      limits.maxStorageTexturesPerShaderStage < 3 || limits.maxStorageBuffersPerShaderStage < 2 ||
      limits.maxSampledTexturesPerShaderStage < 9) {
    throw new Error('FSR 2 needs a core WebGPU device with 256-thread compute workgroups')
  }
  const pipelines = Object.fromEntries(await Promise.all(passes.map(name => compile(device, name))))
  let state, disposed = false
  return {
    dispatch(params) {
      if (disposed) throw new Error('FSR 2 disposed')
      validate(params, limits)
      if (!state?.matches(params.color, params.output)) {
        state?.dispose()
        state = undefined
        state = allocate(device, pipelines, params.color, params.output)
      }
      state.dispatch(params)
    },
    dispose() {
      state?.dispose()
      state = undefined
      disposed = true
    },
  }
}
