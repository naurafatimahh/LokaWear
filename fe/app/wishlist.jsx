import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Screen from '../components/Screen'
import StatusPill from '../components/StatusPill'
import { api } from '../lib/api'
import { ORANGE, rupiah, shadow, useScale } from '../lib/ui'
import { useSession } from '../lib/useSession'

export default function Wishlist() {
  const s = useScale()
  const router = useRouter()
  const session = useSession()
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!session) return
    api('/api/wishlist', { token: session.token }).then((r) => setItems(r.data)).catch((e) => setError(e.message))
  }, [session])

  return (
    <Screen
      title="Wishlist"
      subtitle="Save now, style it later."
      right={<Text style={{ color: ORANGE, fontSize: 9 * s, fontWeight: '500' }}>{items.length} items</Text>}
    >
      {error && <Text style={{ color: '#B91C1C', fontSize: 8 * s }}>{error}</Text>}
      {items.map((p) => (
        <View key={p.wishlist_id} style={[{ backgroundColor: '#fff', borderRadius: 10 * s, padding: 12 * s, marginBottom: 8 * s }, shadow]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 11 * s, fontWeight: '600', color: '#291F1A' }}>{p.product_name}</Text>
            <StatusPill status={p.status} />
          </View>
          <Text style={{ fontSize: 8 * s, color: '#6E6157' }}>{p.brand_name}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 * s }}>
            <Text style={{ fontSize: 10 * s, fontWeight: '700', color: ORANGE }}>{rupiah(p.price)}</Text>
            <Pressable onPress={() => router.push(`/product/${p.product_id}`)}>
              <Text style={{ fontSize: 7.5 * s, fontWeight: '500', color: '#6E6157' }}>View details</Text>
            </Pressable>
          </View>
        </View>
      ))}
      {!error && session && items.length === 0 && (
        <Text style={{ fontSize: 8 * s, textAlign: 'center', color: '#6E6157' }}>Wishlist masih kosong.</Text>
      )}
      <Text style={{ fontSize: 8 * s, color: '#291F1A', marginTop: 4 * s }}>You'll be notified when a brand opens a PO.</Text>
    </Screen>
  )
}
