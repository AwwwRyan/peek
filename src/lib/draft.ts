// The capture handed from Camera to Compose. In memory only: a reload drops it and Compose sends you back to the camera.
export type Draft = { back: Blob; front: Blob }
let current: Draft | null = null
export const setDraft = (d: Draft | null) => void (current = d)
export const getDraft = () => current
