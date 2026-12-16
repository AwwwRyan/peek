import type { Mood } from '../data/peeks'

/** The sticker face drawn for each mood (Compose picker and Feed cards). */
export const MOOD_FACES: { id: Mood; color: string; eyes: string; mouth: string }[] = [
  { id: 'cozy', color: '#FFE14D', eyes: 'M8 10.5q1-1.2 2 0M14 10.5q1-1.2 2 0', mouth: 'M8.5 14.5q3.5 3 7 0' },
  { id: 'hyped', color: '#FF4F8B', eyes: 'M8 9l2 2M10 9l-2 2M14 9l2 2M16 9l-2 2', mouth: 'M8 14h8q-4 5-8 0' },
  { id: 'sleepy', color: '#9EB1FF', eyes: 'M8 11h2.5M13.5 11H16', mouth: 'M9.5 15.5h5' },
  { id: 'focused', color: '#8FD3FF', eyes: 'M8 10h3M13 10h3', mouth: 'M9 15h6' },
  { id: 'chill', color: '#5BD08A', eyes: 'M8 10.5h2M14 10.5h2', mouth: 'M9 14.5q3 2 6 0' },
  { id: 'meh', color: '#FFC98F', eyes: 'M8.5 10h1M14.5 10h1', mouth: 'M9 15.5q3-1.5 6 0' },
]
