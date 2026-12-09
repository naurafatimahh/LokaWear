import { useWindowDimensions } from 'react-native'
import { API_URL } from './api'
// Desain Figma: frame 222 lebar. Ukuran diskalakan dari lebar layar (s = lebar / DESIGN_WIDTH).
export const DESIGN_WIDTH = 222
export const ORANGE = '#C2410C'
export const BG = '#FAF7F2'

export const shadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.25,
  shadowRadius: 4,
  elevation: 4,
}

export const rupiah = (n) => `Rp. ${String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
export const shortMonth = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short' })
export const shortDate = (d) => {
  const date = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
    ? new Date(`${d}T00:00:00`)
    : new Date(d)
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
}

// Image fields can be public URLs or paths returned by the product image uploader.
export const imgSource = (uri) => {
  if (typeof uri !== 'string') return null
  if (/^https?:\/\//i.test(uri)) return { uri }
  if (/^\/uploads\/products\/[a-f0-9-]+\.(?:jpe?g|png|webp)$/i.test(uri)) {
    return { uri: `${API_URL.replace(/\/$/, '')}${uri}` }
  }
  return null
}

export const useScale = () => useWindowDimensions().width / DESIGN_WIDTH

// Label & warna pill status produk (enum products.status di backend)
export const STATUS = {
  pre_order: { label: 'PO Dibuka', bg: ORANGE, fg: '#fff' },
  coming_soon: { label: 'Coming Soon', bg: ORANGE, fg: '#fff' },
  restock: { label: 'Restock', bg: '#DCFCE7', fg: '#166534' },
  available: { label: 'Ready Stock', bg: '#EDE9FE', fg: '#5B21B6' },
  sold_out: { label: 'Sold Out', bg: '#E5E5E5', fg: '#555' },
}
