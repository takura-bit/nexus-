// Helpers for chat attachments (images / PDF / text files).

export const MAX_ATTACH_BYTES = 4 * 1024 * 1024 // 4 MB per file

const TEXT_EXT = /\.(txt|md|markdown|csv|json|ya?ml|js|jsx|ts|tsx|py|rb|go|rs|java|c|cpp|h|css|html|xml|sh|sql|toml|ini|env|log)$/i

export function classifyFile(file) {
  const type = file.type || ''
  if (type.startsWith('image/')) return 'image'
  if (type === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'pdf'
  if (type.startsWith('text/') || TEXT_EXT.test(file.name) || type === 'application/json') {
    return 'text'
  }
  return 'unsupported'
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

function readAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsText(file)
  })
}

// Reads a File into an attachment object suitable for storage + the API.
export async function fileToAttachment(file) {
  const kind = classifyFile(file)
  if (kind === 'unsupported') {
    throw new Error(`Unsupported file type: ${file.name}`)
  }
  if (file.size > MAX_ATTACH_BYTES) {
    throw new Error(`File too large (max 4 MB): ${file.name}`)
  }
  const base = { id: `a_${Date.now()}_${Math.round(file.size)}`, kind, name: file.name }
  if (kind === 'text') {
    return { ...base, text: await readAsText(file) }
  }
  return { ...base, mediaType: file.type || 'application/octet-stream', dataURL: await readAsDataURL(file) }
}

export function stripDataUrl(dataURL) {
  const i = (dataURL || '').indexOf(',')
  return i === -1 ? dataURL : dataURL.slice(i + 1)
}

// Builds the Anthropic message `content` (string or block array) for a message
// that may carry attachments.
export function toApiContent(message) {
  const atts = message.attachments || []
  if (!atts.length) return message.content || ''

  const blocks = []
  for (const a of atts) {
    if (a.kind === 'image') {
      blocks.push({
        type: 'image',
        source: { type: 'base64', media_type: a.mediaType, data: stripDataUrl(a.dataURL) }
      })
    } else if (a.kind === 'pdf') {
      blocks.push({
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: stripDataUrl(a.dataURL) }
      })
    } else if (a.kind === 'text') {
      blocks.push({ type: 'text', text: `Attached file "${a.name}":\n\n${a.text}` })
    }
  }
  if (message.content) blocks.push({ type: 'text', text: message.content })
  return blocks
}
