import { useEffect, useState } from 'react'
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import Screen from '../../components/Screen'
import StatusPill from '../../components/StatusPill'
import { api } from '../../lib/api'
import { ORANGE, imgSource, rupiah, shortDate, shadow, STATUS, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

export default function ProductDetail() {
  const s = useScale()
  const router = useRouter()
  const { id, admin } = useLocalSearchParams()
  const session = useSession()
  const [p, setP] = useState(null)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api(`/api/products/${id}`).then((r) => setP(r.data)).catch((e) => setError(e.message))
  }, [id])

  useEffect(() => {
    if (admin === '1' || !session || session.user.role === 'admin') return
    api('/api/wishlist', { token: session.token }).then((r) => setSaved(r.data.some((x) => String(x.product_id) === String(id)))).catch(() => {})
  }, [admin, session, id])

  const toggle = async () => {
    try {
      await api(saved ? `/api/wishlist/${id}` : '/api/wishlist', { method: saved ? 'DELETE' : 'POST', body: saved ? undefined : { product_id: Number(id) }, token: session.token })
      setSaved(!saved)
    } catch (e) {
      Alert.alert('Wishlist', e.message)
    }
  }

  if (!p) return <Screen title="Product Detail" nav={false}>{error && <Text style={{ color: '#B91C1C' }}>{error}</Text>}</Screen>
  const src = imgSource(p.image)
  const btn = { height: 28 * s, borderRadius: 10 * s, alignItems: 'center', justifyContent: 'center', marginTop: 10 * s, borderWidth: 1, borderColor: ORANGE }

  if (admin === '1' || session?.user.role === 'admin') {
    const field = (label, value) => (
      <View style={{ marginTop: 8 * s }}>
        <Text style={{ fontSize: 7 * s, marginBottom: 3 * s }}>{label}</Text>
        <View style={{ backgroundColor: '#fff', borderRadius: 5 * s, padding: 7 * s, ...shadow }}>
          <Text style={{ fontSize: 8 * s, color: '#332820' }}>{value || '—'}</Text>
        </View>
      </View>
    )

    return (
      <Screen title="Detail Produk" eyebrow="LokaWear" nav={false}>
        <View style={{ height: 132 * s, width: '80%', alignSelf: 'center', borderRadius: 8 * s, backgroundColor: '#FDE6D8', overflow: 'hidden', marginBottom: 9 * s }}>
          {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
        </View>
        {field('Nama Produk', p.product_name)}
        <View style={{ flexDirection: 'row', gap: 8 * s }}>
          <View style={{ flex: 1 }}>{field('Kategori', p.category)}</View>
          <View style={{ flex: 1 }}>{field('Kisaran harga', rupiah(p.price))}</View>
        </View>
        {field('Brand', p.brand_name)}
        {field('Deskripsi', p.description)}
        {field('Instagram', p.instagram_url)}
        {field('TikTok', p.tiktok_url)}
        {field('Status produk', STATUS[p.status]?.label ?? p.status)}
        {p.status === 'pre_order' && (
          <View style={{ flexDirection: 'row', gap: 8 * s }}>
            <View style={{ flex: 1 }}>{field('Buka PO', p.po_start ? shortDate(p.po_start) : null)}</View>
            <View style={{ flex: 1 }}>{field('Tutup PO', p.po_end ? shortDate(p.po_end) : null)}</View>
          </View>
        )}
        {p.status === 'coming_soon' && field('Tanggal rilis', p.po_start ? shortDate(p.po_start) : null)}
      </Screen>
    )
  }

  return (
    <Screen title="Product Detail" nav={false}>
      <View style={{ height: 132 * s, borderRadius: 10 * s, backgroundColor: '#FDE6D8', overflow: 'hidden' }}>
        {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 * s }}>
        <Text style={{ flex: 1, fontSize: 12 * s, fontWeight: '700' }}>{p.product_name}</Text>
        <Text style={{ fontSize: 10 * s }}>{rupiah(p.price)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * s, marginTop: 4 * s }}>
        <Text style={{ fontSize: 7 * s }}>{p.brand_name}</Text>
        <StatusPill status={p.status} />
        {p.status === 'coming_soon' && p.po_start && <Text style={{ fontSize: 5 * s }}>Rilis {shortDate(p.po_start)}</Text>}
        {p.status === 'pre_order' && p.po_end && <Text style={{ fontSize: 5 * s }}>Tutup PO {shortDate(p.po_end)}</Text>}
      </View>
      {p.description && <Text style={{ fontSize: 7 * s, color: '#6E6157', marginTop: 8 * s }}>{p.description}</Text>}
      <Pressable onPress={toggle} style={[btn, { backgroundColor: ORANGE, marginTop: 20 * s }]}>
        <Text style={{ color: '#fff', fontSize: 9 * s, fontWeight: '600' }}>{saved ? 'Remove from wishlist' : 'Save to wishlist'}</Text>
      </Pressable>
      <Pressable onPress={() => router.push(`/brand/${p.brand_id}`)} style={btn}>
        <Text style={{ color: ORANGE, fontSize: 9 * s, fontWeight: '600' }}>Visit Brand</Text>
      </Pressable>
    </Screen>
  )
}
