import { useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import ProductRow from '../components/ProductRow'
import Screen from '../components/Screen'
import { api } from '../lib/api'
import { useScale } from '../lib/ui'

const FILTERS = [['All', null], ['PO Open', 'pre_order'], ['Restock', 'restock']]

export default function Search() {
  const s = useScale()
  const [products, setProducts] = useState([])
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api('/api/products').then((r) => setProducts(r.data)).catch((e) => setError(e.message))
  }, [])

  // Pencarian & filter di sisi klien; cukup untuk katalog kecil (SRS: <5.000 produk).
  const term = q.trim().toLowerCase()
  const shown = products.filter(
    (p) =>
      (!status || p.status === status) &&
      (p.product_name.toLowerCase().includes(term) || p.brand_name.toLowerCase().includes(term))
  )

  return (
    <Screen title="Search" back={false}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search products or brands"
        placeholderTextColor="#756B64"
        style={{ backgroundColor: '#F7F7F7', height: 26 * s, borderRadius: 10 * s, paddingHorizontal: 10 * s, fontSize: 8 * s, elevation: 3 }}
      />
      <View style={{ flexDirection: 'row', gap: 6 * s, marginVertical: 10 * s }}>
        {FILTERS.map(([label, value]) => {
          const on = status === value
          return (
            <Pressable
              key={label}
              onPress={() => setStatus(value)}
              style={{ backgroundColor: on ? '#9B340A' : '#FDE6D8', borderRadius: 12 * s, paddingHorizontal: 12 * s, paddingVertical: 3 * s }}
            >
              <Text style={{ fontSize: 7.5 * s, fontWeight: '500', color: on ? '#fff' : '#9B340A' }}>{label}</Text>
            </Pressable>
          )
        })}
      </View>
      {error ? (
        <Text style={{ color: '#B91C1C', fontSize: 8 * s }}>{error}</Text>
      ) : (
        <Text style={{ fontSize: 7 * s, color: '#756B64', marginBottom: 8 * s }}>{shown.length} products</Text>
      )}
      {shown.map((p) => <ProductRow key={p.product_id} p={p} />)}
      {!error && shown.length === 0 && (
        <Text style={{ fontSize: 8 * s, textAlign: 'center', color: '#756B64' }}>Produk tidak ditemukan.</Text>
      )}
    </Screen>
  )
}
