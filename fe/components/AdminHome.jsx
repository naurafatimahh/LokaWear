import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'
import { ADMIN_TABS, BottomNav } from './Screen'
import { api } from '../lib/api'
import { BG, DESIGN_WIDTH, ORANGE } from '../lib/ui'

const PEACH = '#FDE6D8'
const BORDER = 'rgba(194,65,12,0.2)'
const dateOnly = (value) => value ? String(value).slice(0, 10) : ''
const localToday = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

// Home untuk role "admin". Desain: Figma frame "HomePage" (dashboard admin).
export default function AdminHome({ user, token, onLogout }) {
  const { width } = useWindowDimensions()
  const s = width / DESIGN_WIDTH
  const insets = useSafeAreaInsets()
  const router = useRouter()

  const [stats, setStats] = useState({})
  const [pending, setPending] = useState([])
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [users, brands, products, pend] = await Promise.all([
        api('/api/users', { token }),
        api('/api/brands'),
        api('/api/products'),
        api('/api/brands/pending', { token }),
      ])
      const today = localToday()
      setStats({
        users: users.length,
        brands: brands.data.length,
        products: products.data.filter((p) => ['available', 'pre_order', 'restock'].includes(p.status)).length,
        openPo: products.data.filter(
          (p) => p.status === 'pre_order' && p.po_end && dateOnly(p.po_end) >= today && (!p.po_start || dateOnly(p.po_start) <= today)
        ).length,
      })
      setPending(pend.data)
    } catch (e) {
      setError(e.message)
    }
  }, [token])

  useFocusEffect(useCallback(() => {
    load()
  }, [load]))

  const verify = (brand) => router.push(`/admin/brand/${brand.brand_id}`)

  const Stat = ({ label, value }) => (
    <View style={[styles.statCard, { height: 45 * s, borderRadius: 4 * s, paddingHorizontal: 7 * s, paddingTop: 7 * s }]}>
      <Text style={[styles.statLabel, { fontSize: 7 * s }]}>{label}</Text>
      <Text style={[styles.statValue, { fontSize: 14 * s }]}>{value ?? '-'}</Text>
    </View>
  )

  const Action = ({ label, to }) => (
    <Pressable
      onPress={() => router.push(to)}
      style={[styles.action, { height: 24 * s, borderRadius: 5 * s }]}
    >
      <Text style={[styles.actionText, { fontSize: 8 * s }]}>{label}</Text>
    </Pressable>
  )

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20 * s, paddingTop: insets.top + 8 * s, paddingBottom: 70 * s + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.brandName, { fontSize: 12 * s }]}>LokaWear</Text>
          <Pressable onPress={onLogout} hitSlop={8}>
            <Text style={[styles.logout, { fontSize: 7 * s }]}>Logout</Text>
          </Pressable>
        </View>
        <Text style={[styles.title, { fontSize: 10 * s, marginTop: 4 * s }]}>Halo, {user.name}</Text>

        {error && <Text style={[styles.error, { fontSize: 8 * s }]}>{error}</Text>}

        <View style={[styles.grid, { gap: 3 * s, marginTop: 14 * s }]}>
          <View style={{ width: '49%' }}><Stat label="Total User" value={stats.users} /></View>
          <View style={{ width: '49%' }}><Stat label="Brand" value={stats.brands} /></View>
        </View>
        <View style={[styles.grid, { gap: 3 * s, marginTop: 12 * s }]}>
          <View style={{ width: '49%' }}><Stat label="Produk Aktif" value={stats.products} /></View>
          <View style={{ width: '49%' }}><Stat label="PO Dibuka" value={stats.openPo} /></View>
        </View>

        <View style={[styles.grid, { gap: 3 * s, marginTop: 16 * s }]}>
          <View style={{ width: '49%' }}><Action label="Kelola PO" to="/admin/po" /></View>
          <View style={{ width: '49%' }}><Action label="Laporan" to="/admin/report" /></View>
        </View>

        <Text style={[styles.title, { fontSize: 8 * s, marginTop: 14 * s, marginBottom: 8 * s }]}>Menunggu verifikasi</Text>
        {pending.length === 0 && !error && (
          <Text style={[styles.empty, { fontSize: 8 * s }]}>Tidak ada brand yang menunggu verifikasi.</Text>
        )}
        {pending.map((b) => (
          <View key={b.brand_id} style={[styles.pendingCard, { borderRadius: 4 * s, padding: 8 * s, marginBottom: 12 * s }]}>
            <View style={styles.pendingTop}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[styles.title, { fontSize: 8 * s }]}>{b.brand_name}</Text>
                <Text style={[styles.city, { fontSize: 6 * s }]}>{b.city ?? '-'}</Text>
              </View>
              <View style={[styles.badge, { height: 12 * s, borderRadius: 6 * s, paddingHorizontal: 8 * s }]}>
                <Text style={[styles.badgeText, { fontSize: 6 * s }]}>Menunggu</Text>
              </View>
            </View>
            <Pressable
              onPress={() => verify(b)}
              style={[styles.verifyBtn, { height: 25 * s, width: 51 * s, borderRadius: 5 * s, marginTop: 6 * s }]}
            >
              <Text style={[styles.verifyText, { fontSize: 8 * s }]}>Verifikasi</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>

      <BottomNav tabs={ADMIN_TABS} />
    </View>
  )
}

const cardShadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.17,
  shadowRadius: 4,
  elevation: 3,
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandName: { fontWeight: '700', color: '#000' },
  logout: { color: 'rgba(0,0,0,0.5)', fontWeight: '300' },
  title: { fontWeight: '600', color: '#000' },
  grid: { flexDirection: 'row', justifyContent: 'space-between' },
  statCard: { backgroundColor: '#F7F7F7', borderWidth: 1, borderColor: BORDER, ...cardShadow },
  statLabel: { fontWeight: '600', color: 'rgba(0,0,0,0.4)' },
  statValue: { fontWeight: '700', color: ORANGE, marginTop: 2 },
  action: { backgroundColor: PEACH, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontWeight: '600', color: ORANGE },
  pendingCard: { backgroundColor: '#F7F7F7', borderWidth: 1, borderColor: BORDER, ...cardShadow },
  pendingTop: { flexDirection: 'row', alignItems: 'flex-start' },
  city: { fontWeight: '600', color: 'rgba(0,0,0,0.4)' },
  badge: { backgroundColor: PEACH, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontWeight: '600', color: ORANGE },
  verifyBtn: { backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center' },
  verifyText: { fontWeight: '600', color: '#fff' },
  error: { color: '#B91C1C', marginTop: 12, textAlign: 'center' },
  empty: { textAlign: 'center', color: 'rgba(0,0,0,0.5)' },
})
