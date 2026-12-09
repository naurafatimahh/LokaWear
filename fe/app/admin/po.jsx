import { useCallback, useState } from 'react'
import { Alert, Modal, Pressable, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Screen, { ADMIN_TABS } from '../../components/Screen'
import StatusPill from '../../components/StatusPill'
import { api } from '../../lib/api'
import { ORANGE, rupiah, shadow, shortDate, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

const NEXT_STATUSES = [
  ['Ready Stock', 'available'],
  ['Restock', 'restock'],
  ['Sold Out', 'sold_out'],
]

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

const notificationLabel = (product) => {
  if (product.po_notification_sent_at) return 'Notifikasi Terkirim'
  if (product.po_start && dateOnly(product.po_start) > localToday()) return 'PO Belum Dibuka'
  return isOpenPO(product) ? 'Notifikasi PO' : 'PO Ditutup'
}

export default function AdminPO() {
  const s = useScale()
  const session = useSession()
  const [products, setProducts] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    if (!session) return
    setError(null)
    api('/api/products', { token: session.token })
      .then(({ data }) => setProducts(data.filter((p) => ['pre_order', 'coming_soon'].includes(p.status))))
      .catch((e) => setError(e.message))
  }, [session])
  useFocusEffect(load)

  const updateStatus = async (status) => {
    if (!selected || busy) return
    setBusy(true)
    try {
      await api(`/api/products/${selected.product_id}/status`, {
        method: 'PATCH',
        token: session.token,
        body: { status },
      })
      setSelected(null)
      load()
    } catch (e) {
      Alert.alert('Gagal mengubah status', e.message)
    } finally {
      setBusy(false)
    }
  }

  const notify = async (product) => {
    if (busy) return
    setBusy(true)
    try {
      const result = await api(`/api/products/${product.product_id}/notify-po`, {
        method: 'POST',
        token: session.token,
      })
      Alert.alert('Notifikasi PO terkirim', result.message)
      load()
    } catch (e) {
      Alert.alert('Gagal mengirim notifikasi', e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title="Kelola PO" eyebrow="LokaWear" back={false} tabs={ADMIN_TABS}>
      {error && <Text style={{ color: '#B91C1C', fontSize: 8 * s, marginBottom: 8 * s }}>{error}</Text>}
      {products.map((p) => (
        <View key={p.product_id} style={[{ backgroundColor: '#F7F7F7', borderWidth: 1, borderColor: 'rgba(194,65,12,0.2)', borderRadius: 5 * s, padding: 8 * s, marginBottom: 12 * s }, shadow]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 7 * s }}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontSize: 8 * s, fontWeight: '600' }}>{p.product_name}</Text>
              <Text numberOfLines={1} style={{ fontSize: 6 * s, color: '#756B64' }}>
                {p.brand_name} · {rupiah(p.price)}
              </Text>
              {p.po_end && <Text style={{ fontSize: 6 * s, color: '#756B64' }}>Tutup {shortDate(p.po_end)}</Text>}
            </View>
            <StatusPill status={p.status} />
          </View>
          <View style={{ flexDirection: 'row', gap: 6 * s }}>
            <Pressable
              onPress={() => setSelected(p)}
              style={{ borderWidth: 1, borderColor: ORANGE, borderRadius: 5 * s, minHeight: 21 * s, paddingHorizontal: 8 * s, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}
            >
              <Text style={{ fontSize: 7 * s, color: ORANGE, fontWeight: '600' }}>Update Status</Text>
            </Pressable>
            {p.status === 'pre_order' && (
              <Pressable
                onPress={() => notify(p)}
                disabled={!isOpenPO(p) || !!p.po_notification_sent_at || busy}
                style={{ borderRadius: 5 * s, minHeight: 21 * s, paddingHorizontal: 8 * s, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE, opacity: !isOpenPO(p) || p.po_notification_sent_at || busy ? 0.55 : 1 }}
              >
                <Text style={{ fontSize: 7 * s, color: '#fff', fontWeight: '600' }}>
                  {notificationLabel(p)}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}
      {!error && products.length === 0 && (
        <Text style={{ fontSize: 8 * s, textAlign: 'center', color: '#6E6157' }}>Tidak ada PO atau produk terjadwal.</Text>
      )}
      <View style={{ backgroundColor: '#FDE6D8', borderRadius: 5 * s, padding: 8 * s, marginTop: 2 * s }}>
        <Text style={{ fontSize: 6 * s, color: ORANGE }}>
          Saat PO dibuka, notifikasi dikirim kepada pengguna yang menyimpan produk di wishlist.
        </Text>
      </View>

      <Modal transparent animationType="fade" visible={!!selected} onRequestClose={() => setSelected(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', paddingHorizontal: 24 * s }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 8 * s, padding: 14 * s, ...shadow }}>
            <Text style={{ fontSize: 10 * s, fontWeight: '700', marginBottom: 10 * s }}>Update Status</Text>
            <Text numberOfLines={1} style={{ fontSize: 8 * s, color: '#6E6157', marginBottom: 10 * s }}>{selected?.product_name}</Text>
            {NEXT_STATUSES.filter(([, value]) => value !== selected?.status).map(([label, status]) => (
              <Pressable
                key={status}
                onPress={() => updateStatus(status)}
                disabled={busy}
                style={{ minHeight: 28 * s, borderRadius: 5 * s, backgroundColor: '#FDE6D8', alignItems: 'center', justifyContent: 'center', marginBottom: 6 * s }}
              >
                <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>{label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setSelected(null)} disabled={busy} style={{ minHeight: 25 * s, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#6E6157', fontSize: 8 * s }}>Batal</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}
