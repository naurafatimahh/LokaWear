import { Alert } from 'react-native'
import AdminList, { confirm } from '../../components/AdminList'
import { api } from '../../lib/api'

export default function AdminUsers() {
  const load = async (token) => {
    const users = await api('/api/users', { token })
    return users.map((u) => ({
      id: u.user_id,
      title: u.name,
      sub: u.email,
      actions: [
        { label: 'Lihat', run: async () => Alert.alert(u.name, `Email: ${u.email}\nRole: ${u.role}`) },
        { label: 'Hapus', run: () => confirm(`Hapus user "${u.name}"?`, () => api(`/api/users/${u.user_id}`, { method: 'DELETE', token })) },
      ],
    }))
  }
  return <AdminList title="Kelola User" placeholder="Cari nama atau email..." load={load} />
}
