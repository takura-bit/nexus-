// Shared model catalogue used by the settings panel and the per-chat picker.
export const MODELS = [
  {
    id: 'claude-haiku-4-5-20251001',
    short: 'Haiku 4.5',
    label: 'Haiku 4.5 — fast & cheap'
  },
  {
    id: 'claude-sonnet-4-6',
    short: 'Sonnet 4.6',
    label: 'Sonnet 4.6 — balanced'
  },
  {
    id: 'claude-opus-4-8',
    short: 'Opus 4.8',
    label: 'Opus 4.8 — deepest reasoning'
  }
]

export function modelShort(id) {
  const m = MODELS.find((x) => x.id === id)
  return m ? m.short : id
}
