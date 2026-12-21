// Only the standalone archive supplies inlined media. Hosted builds retain
// normal cacheable URLs, including paths stored in exported voice definitions.
const packed = typeof __PACKED_MEDIA__ === 'undefined' ? null : __PACKED_MEDIA__
export const media = path => packed?.[path] ?? path
