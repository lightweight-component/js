import sharp from 'sharp'

function format(b) {
  if (b.subarray(0,8).toString('hex') === '89504e470d0a1a0a') return 'png'
  if (b.subarray(0,3).toString('hex') === 'ffd8ff') return 'jpeg'
  if (/^GIF8[79]a/.test(b.toString('latin1',0,6))) return 'gif'
  if (b.toString('latin1',0,4) === 'RIFF' && b.toString('latin1',8,12) === 'WEBP') return 'webp'
}

// APNG 的动画控制块位于首个 IDAT 之前，直接解码可能只得到第一帧。
function animatedPng(bytes) {
  for (let offset = 8; offset + 12 <= bytes.length; offset += bytes.readUInt32BE(offset) + 12) {
    const type = bytes.toString('latin1', offset + 4, offset + 8)
    if (type === 'acTL') return true
    if (type === 'IDAT') break
  }
  return false
}

export async function prepareImage(bytes, convertToWebp) {
  const ext = format(bytes)
  if (!ext) return
  const original = { bytes, ext }
  if (!convertToWebp || ext === 'gif' || ext === 'webp' || (ext === 'png' && animatedPng(bytes)))
    return original

  try {
    const image = sharp(bytes, { limitInputPixels: 50_000_000 })
    const { width, height, bitsPerSample } = await image.metadata()
    // WebP 的单边上限是 16383 像素，每个通道最多 8 位。
    if (width > 16383 || height > 16383 || bitsPerSample > 8) return original
    const settings = ext === 'png' ? { lossless:true, exact:true } : { quality:85 }
    const webp = await image.autoOrient().webp(settings).toBuffer()
    if (webp.length < bytes.length) return { bytes:webp, ext:'webp' }
  } catch (e) {
    console.warn('WebP 转换失败，保留原图', e.message)
  }
  return original
}
