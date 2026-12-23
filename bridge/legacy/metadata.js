const limits = Object.freeze({ sourceBytes: 1024 * 1024, catalogBytes: 24 * 1024 * 1024, files: 240 });
const encoder = new TextEncoder();
const basename = filename => String(filename).split('/').at(-1);

export function validateScriptName(filename) {
  if (typeof filename !== 'string' || filename.length > 180 ||
      !/\.lua$/i.test(filename) || filename.startsWith('/') || /[\x00-\x1f\x7f\\:]/.test(filename) ||
      filename.split('/').some(part => !part || part === '.' || part === '..')) {
    throw Error('Use a relative Lua filename from the supplied scenario files.');
  }
  return filename;
}

export function validateSource(source, filename) {
  if (typeof source !== 'string' || !source.trim()) throw Error(`Lua script ${filename} is empty.`);
  if (source.includes('\0') || source.startsWith('\x1b')) throw Error(`Lua script ${filename} must contain Lua source text.`);
  const bytes = encoder.encode(source).length;
  if (bytes > limits.sourceBytes) throw Error(`Lua script ${filename} exceeds the 1 MB source limit.`);
  return bytes;
}

export function readLegacyMetadata(filename, source) {
  if (typeof source !== 'string') throw Error('Provide the Lua scenario source.');
  filename = validateScriptName(filename);
  const prefix = basename(filename).replace(/^scenario_/i, '').replace(/\.lua$/i, '');
  const id = `legacy-${prefix.replace(/[^a-z0-9_-]/gi, '-').toLowerCase().slice(0, 70)}`;
  const meta = { id, filename, title: prefix.replace(/[_-]/g, ' '), description: '', category: 'Imported Lua', settings: [] };
  const specs = new Map();
  // EmptyEpsilon metadata occupies the leading comment block. Multiple ---
  // lines supplement the scenario description, while settings remain single-line.
  let readingDescription = false;
  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (!/^\s*--/.test(line)) break;
    const setting = /^\s*--\s*Setting\[([^\]]+)\]\s*:\s*(.*)$/i.exec(line);
    const option = /^\s*--\s*([^\[]+?)\[([^\]|]+)(?:\|([^\]]+))?\]\s*:\s*(.*)$/i.exec(line);
    if (setting) {
      const key = setting[1].trim();
      if (key && !specs.has(key)) {
        const spec = { id: key, key, label: key, description: setting[2].trim(), default: null, options: [] };
        specs.set(key, spec);
        meta.settings.push(spec);
      }
      readingDescription = false;
      continue;
    }
    if (option && specs.has(option[1].trim())) {
      const spec = specs.get(option[1].trim());
      const value = option[2].trim();
      if (!spec.options.some(item => item.value === value)) {
        spec.options.push({ value, label: value, description: option[4].trim() });
        if (option[3]?.trim().toLowerCase() === 'default') spec.default = value;
      }
      continue;
    }
    const name = /^\s*--\s*Name:\s*(.*)$/i.exec(line);
    const description = /^\s*--\s*Description:\s*(.*)$/i.exec(line);
    const category = /^\s*--\s*(?:Type|Category):\s*(.*)$/i.exec(line);
    if (name) { meta.title = name[1].trim() || meta.title; readingDescription = false; }
    else if (description) { meta.description = description[1].trim(); readingDescription = true; }
    else if (category) { meta.category = category[1].trim() || meta.category; readingDescription = false; }
    else if (readingDescription && /^\s*---/.test(line)) {
      const paragraph = line.replace(/^\s*---\s?/, '').trim();
      if (paragraph) meta.description += `\n${paragraph}`;
    }
  }
  for (const item of meta.settings) item.default ??= item.options[0]?.value ?? '';
  // Discovery only. Runtime authorization requires an actual Lua binding.
  if (/\bEEAI\s*\.\s*giveShipAutonomy\s*\(/.test(source)) meta.hailActors=true;
  if (/\bEEAI\s*\.\s*choose\s*\(/.test(source)) meta.aiChoices=true;
  return meta;
}

export function prepareLegacyFiles(filename, source, files = {}) {
  const result = Object.create(null);
  const entries = files instanceof Map ? [...files] : Object.entries(files);
  if (entries.length >= limits.files) throw Error('Too many Lua files supplied.');
  let total = validateSource(source, filename);
  for (const [name, text] of entries) {
    validateScriptName(name);
    if (name === filename) continue;
    total += validateSource(text, name);
    if (total > limits.catalogBytes) throw Error('Supplied Lua library exceeds the 24 MB limit.');
    result[name] = text;
  }
  result[filename] = source;
  return Object.freeze(result);
}
