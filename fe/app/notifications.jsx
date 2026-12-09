import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Screen from '../components/Screen'
import { api } from '../lib/api'
import { shadow, useScale } from '../lib/ui'
import { useSession } from '../lib/useSession'

const TYPE = {
  po: { label: 'PO Open', bg: '#FDE6D8', fg: '#B63C08' },
  restock: { label: 'Restock', bg: '#DCFCE7', fg: '#166534' },
  new_collection: { label: 'New collection', bg: '#EDE9FE', fg: '#5B21B6' },
}

export default function Notifications() {
  const s = useScale()
  const router = useRouter()
  const session = useSession()
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!session) return
    api('/api/notifications', { token: session.token }).then((r) => setItems(r.data)).catch((e) => setError(e.message))
  }, [session])

  const open = (n) => {
    if (!n.is_read) api(`/api/notifications/${n.notification_id}/read`, { method: 'PATCH', token: session.token }).catch(() => {})
    setItems((all) => all.map((x) => (x === n ? { ...x, is_read: 1 } : x)))
    if (n.product_id) router.push(`/product/${n.product_id}`)
  }

  return (
    <Screen title="Notifications">
      {error && <Text style={{ color: '#B91C1C', fontSize: 8 * s }}>{error}</Text>}
      {items.map((n) => {
        const t = TYPE[n.type] ?? TYPE.po
        return (
          <Pressable
            key={n.notification_id}
            onPress={() => open(n)}
            style={[{ backgroundColor: n.is_read ? '#fff' : '#FFF4EC', borderRadius: 10 * s, padding: 10 * s, marginBottom: 8 * s, flexDirection: 'row', gap: 8 * s }, shadow]}
          >
            <View style={{ alignSelf: 'center', backgroundColor: t.bg, borderRadius: 7 * s, paddingHorizontal: 6 * s, paddingVertical: 2 * s }}>
              <Text style={{ fontSize: 6.5 * s, color: t.fg }}>{t.label}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 8.5 * s, fontWeight: '700', color: '#161412' }}>{n.title}</Text>
              <Text style={{ fontSize: 7 * s, color: '#756B64' }}>{n.message}</Text>
              <Text style={{ fontSize: 7 * s, color: '#756B64', marginTop: 3 * s }}>{new Date(n.created_at).toLocaleDateString('id-ID')}</Text>
            </View>
          </Pressable>
        )
      })}
      {!error && session && items.length === 0 && (
        <Text style={{ fontSize: 8 * s, textAlign: 'center', color: '#756B64' }}>Belum ada notifikasi.</Text>
      )}
    </Screen>
  )
}
