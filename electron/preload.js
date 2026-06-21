const { contextBridge, ipcRenderer } = require('electron')

// Safe, minimal API surface exposed to the renderer.
contextBridge.exposeInMainWorld('nexus', {
  // Start a streaming chat. Returns the streamId used for events / abort.
  sendMessage: (payload) => {
    ipcRenderer.send('chat:send', payload)
    return payload.streamId
  },
  abort: (streamId) => ipcRenderer.send('chat:abort', streamId),

  // Streaming event subscriptions. Each returns an unsubscribe function.
  onChunk: (cb) => subscribe('chat:chunk', cb),
  onTool: (cb) => subscribe('chat:tool', cb),
  onDone: (cb) => subscribe('chat:done', cb),
  onError: (cb) => subscribe('chat:error', cb),

  // API key management (encrypted via safeStorage, .env fallback).
  getKeys: () => ipcRenderer.invoke('keys:get'),
  setKeys: (values) => ipcRenderer.invoke('keys:set', values),

  // Ask the model for a short conversation title.
  generateTitle: (messages) => ipcRenderer.invoke('chat:title', { messages }),

  // Summarize earlier messages to compress context.
  summarize: (messages) => ipcRenderer.invoke('chat:summarize', { messages }),

  // File-based data store (agents + conversations).
  loadStore: () => {
    try {
      return ipcRenderer.sendSync('store:load')
    } catch {
      return null
    }
  },
  saveStore: (data) => ipcRenderer.invoke('store:save', data),
  saveStoreSync: (data) => {
    try {
      return ipcRenderer.sendSync('store:save-sync', data)
    } catch {
      return false
    }
  }
})

function subscribe(channel, cb) {
  const listener = (_event, data) => cb(data)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}
