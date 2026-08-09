import { registerSW } from 'virtual:pwa-register'

// Reactive state consumed by UpdatePrompt.svelte.
export const pwa = $state({
  needRefresh: false,
  applyUpdate: async () => {},
})

const updateSW = registerSW({
  onNeedRefresh() {
    pwa.needRefresh = true
  },
})

pwa.applyUpdate = async () => {
  // true → reload the page after the new SW activates.
  await updateSW(true)
}
