import { useRouter } from 'expo-router'
import AdminList, { confirm } from '../../components/AdminList'
import { api } from '../../lib/api'

const BADGE = {
  pending: { label: 'Menunggu' },
  verified: { label: 'Terverifikasi', bg: '#DCFCE7', fg: '#166534' },
  rejected: { label: 'Ditolak', bg: '#FEE2E2', fg: '#991B1B' },
}

export default function AdminBrands() {
  const router = useRouter()
  const load = async (token) => {
    const { data } = await api('/api/brands')
    return data.map((b) => ({
      id: b.brand_id,
      title: b.brand_name,
      sub: b.city,
      badge: BADGE[b.verification_status],
      actions: [
        ...(b.verification_status === 'verified'
          ? [{ label: 'Lihat', run: async () => router.push(`/admin/brand/${b.brand_id}`) }]
          : [{ label: 'Verifikasi', primary: true, run: async () => router.push(`/admin/brand/${b.brand_id}`) }]),
        { label: 'Hapus', run: () => confirm(`Hapus brand "${b.brand_name}"?`, () => api(`/api/brands/${b.brand_id}`, { method: 'DELETE', token })) },
      ],
    }))
  }
  return <AdminList title="Kelola Brand" placeholder="Cari Brand..." load={load} />
}
