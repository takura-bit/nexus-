import { DEFAULT_AGENTS } from '../agents/defaultAgents.js'

// Maps a built-in agent id to the i18n keys for its display strings.
const LOCALE_KEYS = {
  atlas: { title: 'atlasTitle', tagline: 'atlasTagline', capabilities: 'atlasCaps' },
  nova: { title: 'novaTitle', tagline: 'novaTagline', capabilities: 'novaCaps' },
  muse: { title: 'museTitle', tagline: 'museTagline', capabilities: 'museCaps' }
}

// Returns a display copy of a built-in agent with title/tagline/capabilities
// localized to the current UI language — but ONLY for fields the user hasn't
// edited (still equal to the shipped English default). Custom agents and edited
// fields are returned unchanged.
export function localizeAgent(agent, t) {
  if (!agent) return agent
  const keys = LOCALE_KEYS[agent.id]
  const def = DEFAULT_AGENTS.find((a) => a.id === agent.id)
  if (!keys || !def || !agent.builtin) return agent

  const out = { ...agent }
  if (agent.title === def.title) out.title = t(keys.title)
  if (agent.tagline === def.tagline) out.tagline = t(keys.tagline)
  if (JSON.stringify(agent.capabilities) === JSON.stringify(def.capabilities)) {
    out.capabilities = t(keys.capabilities)
  }
  return out
}
