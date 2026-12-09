import { useRouter } from 'expo-router'
import AdminList, { confirm } from '../../components/AdminList'
import { api } from '../../lib/api'
import { STATUS, rupiah } from '../../lib/ui'

// Kelola Produk + PO: moderasi (lihat, hapus) semua produk. Status PO diubah oleh brand pemilik.
export default function AdminProducts() {
  const router = useRouter()
  const load = async (token) => {
    const { data } = await api('/api/products')
    return data.map((p) => ({
      id: p.product_id,
      title: p.product_name,
      sub: `${p.category || p.brand_name} - ${rupiah(p.price)}`,
      search: p.brand_name,
      badge: STATUS[p.status] && { label: STATUS[p.status].label, bg: STATUS[p.status].bg, fg: STATUS[p.status].fg },
      actions: [
        { label: 'Lihat', run: async () => router.push(`/product/${p.product_id}?admin=1`) },
        { label: 'Hapus', run: () => confirm(`Hapus produk "${p.product_name}"?`, () => api(`/api/products/${p.product_id}`, { method: 'DELETE', token })) },
      ],
    }))
  }
  return <AdminList title="Kelola Produk" placeholder="Cari produk atau brand..." load={load} />
}
