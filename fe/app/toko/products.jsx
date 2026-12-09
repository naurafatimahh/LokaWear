import { useCallback, useEffect, useState } from 'react'
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Screen, { BRAND_TABS } from '../../components/Screen'
import StatusPill from '../../components/StatusPill'
import { api } from '../../lib/api'
import { ORANGE, imgSource, rupiah, shadow, shortDate, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

const dateOnly = (value) => value ? String(value).slice(0, 10) : ''
const localToday = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}
const isOpenPO = (product) => {
  const today = localToday()
  return product.status === 'pre_order' &&
    product.po_end &&
    dateOnly(product.po_end) >= today &&
    (!product.po_start || dateOnly(product.po_start) <= today)
}
const poNotificationLabel = (product, sending) => {
  if (product.po_notification_sent_at) return 'Terkirim'
  if (product.po_start && dateOnly(product.po_start) > localToday()) return 'PO belum buka'
  if (!isOpenPO(product)) return 'PO ditutup'
  return sending ? 'Mengirim...' : 'Kirim Notif.'
}

export default function TokoProducts() {
  const s = useScale()
  const router = useRouter()
  const session = useSession()
  const [products, setProducts] = useState([])
  const [error, setError] = useState(null)
  const [q, setQ] = useState('')
  const [sendingProductId, setSendingProductId] = useState(null)

  const load = useCallback(() => {
    if (!session) return
    api('/api/brands/mine', { token: session.token })
      .then(async (r) => {
        const ids = r.data.brands.map((b) => b.brand_id)
        const all = await api('/api/products')
        setProducts(all.data.filter((p) => ids.includes(p.brand_id)))
      })
      .catch((e) => setError(e.message))
  }, [session])
  useFocusEffect(load)

  const remove = (p) =>
    Alert.alert('Hapus produk', `Hapus "${p.product_name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () =>
          api(`/api/products/${p.product_id}`, { method: 'DELETE', token: session.token })
            .then(load)
            .catch((e) => Alert.alert('Gagal', e.message)),
      },
    ])

  const notifyPO = async (product) => {
    if (sendingProductId) return
    setSendingProductId(product.product_id)
    try {
      const result = await api(`/api/products/${product.product_id}/notify-po`, {
        method: 'POST',
        token: session.token,
      })
      Alert.alert('Notifikasi PO terkirim', result.message)
      load()
    } catch (e) {
      const message = e.status === 404
        ? 'Endpoint notifikasi belum tersedia di backend yang berjalan. Restart backend lalu coba lagi.'
        : e.message
      Alert.alert('Gagal mengirim notifikasi', message)
    } finally {
      setSendingProductId(null)
    }
  }

  const Group = ({ title, list }) =>
    list.length > 0 && (
      <>
        <Text style={{ fontSize: 8 * s, fontWeight: '300', marginTop: 8 * s, marginBottom: 6 * s }}>{title}</Text>
        {list.map((p) => {
          const src = imgSource(p.image)
          return (
            <View key={p.product_id} style={[{ opacity: p.status === 'coming_soon' ? 0.6 : 1, backgroundColor: '#fff', borderRadius: 5 * s, padding: 8 * s, marginBottom: 10 * s, flexDirection: 'row', alignItems: 'center' }, shadow]}>
              <View style={{ width: 35 * s, height: 35 * s, borderRadius: 5 * s, backgroundColor: '#FDE6D8', overflow: 'hidden' }}>
                {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
              </View>
              <View style={{ flex: 1, marginLeft: 8 * s, gap: 2 * s }}>
                <Text numberOfLines={1} style={{ fontSize: 8 * s }}>{p.product_name}</Text>
                <Text style={{ fontSize: 7 * s, fontWeight: '300' }}>
                  {p.category ? `${p.category} · ` : ''}{rupiah(p.price)}
                  {p.status === 'coming_soon' && p.po_start ? ` - Rilis ${shortDate(p.po_start)}` : ''}
                  {p.status === 'pre_order' && p.po_end ? ` - Tutup PO ${shortDate(p.po_end)}` : ''}
                </Text>
                <View style={{ alignSelf: 'flex-start' }}><StatusPill status={p.status} /></View>
              </View>
              <View style={{ gap: 6 * s, alignItems: 'flex-end' }}>
                <Pressable onPress={() => router.push(`/toko/form?id=${p.product_id}`)}>
                  <Text style={{ fontSize: 9 * s, color: ORANGE }}>Edit</Text>
                </Pressable>
                <Pressable onPress={() => remove(p)}>
                  <Text style={{ fontSize: 8 * s, color: '#991B1B' }}>Hapus</Text>
                </Pressable>
                {p.status === 'pre_order' && (
                  <Pressable
                    onPress={() => notifyPO(p)}
                    disabled={!isOpenPO(p) || !!p.po_notification_sent_at || sendingProductId !== null}
                    style={{ opacity: !isOpenPO(p) || !!p.po_notification_sent_at || sendingProductId !== null ? 0.5 : 1 }}
                  >
                    <Text style={{ fontSize: 6 * s, color: ORANGE }}>
                      {poNotificationLabel(p, sendingProductId === p.product_id)}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          )
        })}
      </>
    )

  const shown = products.filter((p) => p.product_name.toLowerCase().includes(q.trim().toLowerCase()))

  // "Draft" di Figma belum ada di backend; coming_soon ditampilkan sebagai Terjadwal.
  return (
    <Screen title="Produk saya" subtitle={`Jumlah produk: ${products.length}`} back={false} tabs={BRAND_TABS}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Cari Produk"
        placeholderTextColor="#444"
        style={{ backgroundColor: '#F7F7F7', borderWidth: 0.5, borderColor: '#837979', borderRadius: 5 * s, height: 22 * s, paddingHorizontal: 8 * s, fontSize: 8 * s, marginBottom: 10 * s }}
      />
      <Text style={{ fontSize: 6 * s, color: '#756B64', marginBottom: 8 * s }}>
        Kirim notifikasi PO kepada pengguna yang me-wishlist produk. Notifikasi Restock terkirim otomatis saat status diubah.
      </Text>
      {error && <Text style={{ color: '#B91C1C', fontSize: 8 * s }}>{error}</Text>}
      <Group title="Terunggah" list={shown.filter((p) => p.status !== 'coming_soon')} />
      <Group title="Terjadwal" list={shown.filter((p) => p.status === 'coming_soon')} />
      {!error && session && products.length === 0 && (
        <Text style={{ fontSize: 8 * s, textAlign: 'center', color: '#6E6157' }}>Belum ada produk.</Text>
      )}
    </Screen>
  )
}
