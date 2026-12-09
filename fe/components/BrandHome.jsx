import { useEffect, useState } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { BottomNav, BRAND_TABS } from './Screen'
import { api } from '../lib/api'
import { BG, DESIGN_WIDTH, ORANGE, imgSource, rupiah, shadow, shortDate } from '../lib/ui'

export default function BrandHome({ user, token }) {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const s = width / DESIGN_WIDTH
  const insets = useSafeAreaInsets()
  const [dash, setDash] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api('/api/brands/mine', { token })
      .then((r) => setDash(r.data))
      .catch((e) => setError(e.message))
  }, [token])

  const brand = dash?.brands[0]
  const stats = dash?.stats

  const Stat = ({ label, value, style }) => (
    <View style={[styles.statCard, { borderRadius: 8 * s, padding: 8 * s, minHeight: 39 * s }, style]}>
      <Text style={[styles.muted, { fontSize: 7 * s }]}>{label}</Text>
      <Text style={[styles.statValue, { fontSize: 14 * s }]}>{value ?? '-'}</Text>
    </View>
  )

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20 * s, paddingTop: insets.top + 16 * s, paddingBottom: 60 * s + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.greeting, { fontSize: 13 * s }]}>Halo, {brand?.brand_name ?? user.name}</Text>
        <Text style={[styles.muted, { fontSize: 8 * s, marginTop: 2 * s }]}>Kelola produk dan jadwal PO tokomu</Text>

        <Pressable
          onPress={() => router.push('/toko/form')}
          style={[styles.callout, { borderRadius: 7 * s, padding: 10 * s, marginTop: 18 * s, minHeight: 49 * s }]}
        >
          <View style={{ flex: 1, paddingRight: 8 * s }}>
            <Text style={[styles.calloutTitle, { fontSize: 9 * s }]}>Punya produk baru?</Text>
            <Text style={[styles.calloutText, { fontSize: 7 * s, marginTop: 2 * s }]}>Tambahkan produk dan atur jadwal PO-nya.</Text>
          </View>
          <View style={[styles.addButton, { borderRadius: 6 * s, paddingHorizontal: 9 * s, paddingVertical: 6 * s }]}>
            <Text style={{ color: ORANGE, fontWeight: '700', fontSize: 7 * s }}>+ Tambah</Text>
          </View>
        </Pressable>

        {error && <Text style={[styles.error, { fontSize: 8 * s }]}>{error}</Text>}

        <Stat label="Peminat wishlist" value={stats?.wishlist_count} style={{ marginTop: 9 * s, minHeight: 47 * s }} />
        <View style={{ flexDirection: 'row', gap: 8 * s, marginTop: 8 * s }}>
          <Stat label="Total Produk" value={stats?.product_count} style={{ flex: 1 }} />
          <Stat label="PO aktif" value={stats?.active_po_count} style={{ flex: 1 }} />
        </View>

        <Text style={[styles.sectionTitle, { fontSize: 10 * s, marginTop: 20 * s, marginBottom: 8 * s }]}>
          Pre Order yang sedang berjalan
        </Text>
        {dash?.activeProducts.length === 0 && (
          <Text style={[styles.muted, { fontSize: 8 * s, textAlign: 'center', marginTop: 8 * s }]}>Belum ada PO yang sedang berjalan.</Text>
        )}
        {dash?.activeProducts.map((p) => {
          const src = imgSource(p.image)
          return (
            <Pressable
              key={p.product_id}
              onPress={() => router.push(`/toko/form?id=${p.product_id}`)}
              style={[styles.productCard, { borderRadius: 7 * s, padding: 8 * s, marginBottom: 9 * s, minHeight: 48 * s }]}
            >
              <View style={[styles.thumb, { width: 39 * s, height: 39 * s, borderRadius: 7 * s }]}>
                {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
              </View>
              <View style={{ marginLeft: 8 * s, flex: 1 }}>
                <Text numberOfLines={1} style={[styles.productName, { fontSize: 8 * s }]}>{p.product_name}</Text>
                <Text numberOfLines={1} style={[styles.muted, { fontSize: 6 * s, marginTop: 2 * s }]}>
                  {rupiah(p.price)} · Tutup PO {shortDate(p.po_end)}
                </Text>
                <View style={[styles.socialTag, { borderRadius: 8 * s, marginTop: 3 * s, paddingHorizontal: 7 * s, paddingVertical: 1 * s }]}>
                  <Text style={{ fontSize: 5 * s, color: '#fff' }}>Instagram</Text>
                </View>
              </View>
            </Pressable>
          )
        })}
      </ScrollView>
      <BottomNav tabs={BRAND_TABS} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  greeting: { fontWeight: '700', color: '#000' },
  muted: { color: '#6E6157', fontWeight: '300' },
  callout: { backgroundColor: ORANGE, flexDirection: 'row', alignItems: 'center', ...shadow },
  calloutTitle: { fontWeight: '700', color: '#fff' },
  calloutText: { color: '#fff' },
  addButton: { backgroundColor: '#fff' },
  statCard: { backgroundColor: '#fff', ...shadow },
  statValue: { fontWeight: '700', color: ORANGE, marginTop: 3 },
  sectionTitle: { fontWeight: '700', color: '#000' },
  productCard: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', ...shadow },
  thumb: { backgroundColor: '#FDE6D8', overflow: 'hidden' },
  productName: { fontWeight: '500', color: '#000' },
  socialTag: { alignSelf: 'flex-start', backgroundColor: ORANGE },
  error: { color: '#B91C1C', marginTop: 10, textAlign: 'center' },
})
