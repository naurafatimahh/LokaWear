import { useEffect, useState } from 'react'
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { BottomNav } from './Screen'
import { api } from '../lib/api'
import { BG, DESIGN_WIDTH, ORANGE, imgSource, rupiah, shadow, shortMonth } from '../lib/ui'

// "Ends in 2 days" untuk label di kartu Closing Soon
const endsIn = (end) => {
  const days = Math.ceil((new Date(end) - Date.now()) / 86400000)
  return days <= 1 ? 'Ends today' : `Ends in ${days} days`
}

export default function UserHome({ user }) {
  const { width } = useWindowDimensions()
  const s = width / DESIGN_WIDTH
  const insets = useSafeAreaInsets()
  const router = useRouter()

  const [products, setProducts] = useState([])
  const [brands, setBrands] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([api('/api/products'), api('/api/brands')])
      .then(([p, b]) => {
        setProducts(p.data)
        setBrands(b.data)
      })
      .catch((e) => setError(e.message))
  }, [])

  // Backend belum punya endpoint rekomendasi/stok, jadi pengelompokan dilakukan di sini dari data produk.
  const now = Date.now()
  const upcoming = products
    .filter((p) => p.po_start && new Date(p.po_start) > now)
    .sort((a, b) => new Date(a.po_start) - new Date(b.po_start))
    .slice(0, 3)
  const closingSoon = products
    .filter((p) => p.po_end && new Date(p.po_end) > now && !(p.po_start && new Date(p.po_start) > now))
    .sort((a, b) => new Date(a.po_end) - new Date(b.po_end))
    .slice(0, 3)
  const recommended = [
    ...products.filter((p) => p.status === 'coming_soon'),
    ...products.filter((p) => p.status === 'restock'),
    ...products.filter((p) => p.status === 'pre_order'),
    ...products.filter((p) => p.status === 'available'),
    ...products.filter((p) => p.status === 'sold_out'),
  ].slice(0, 10)
  const backInStock = products.filter((p) => p.status === 'restock').slice(0, 10)
  const collections = brands
    .map((brand) => ({
      brand,
      products: products.filter((product) => product.brand_id === brand.brand_id),
    }))
    .filter((collection) => collection.products.length > 0)

  const Title = ({ children }) => (
    <Text style={[styles.sectionTitle, { fontSize: 10 * s, marginTop: 14 * s, marginBottom: 8 * s }]}>{children}</Text>
  )

  const RecommendedCard = ({ product }) => {
    const src = imgSource(product.image)
    const badge = {
      coming_soon: { label: 'New', backgroundColor: '#DCEBFF', color: '#245A9B' },
      pre_order: { label: 'Pre-order', backgroundColor: '#FDE6D8', color: ORANGE },
      restock: { label: 'Restock', backgroundColor: '#85DE98', color: '#145522' },
      available: { label: 'Ready Stock', backgroundColor: '#EDE9FE', color: '#5B21B6' },
      sold_out: { label: 'Sold Out', backgroundColor: '#E5E5E5', color: '#555' },
    }[product.status] ?? { label: 'Ready Stock', backgroundColor: '#EDE9FE', color: '#5B21B6' }

    return (
      <Pressable
        onPress={() => router.push(`/product/${product.product_id}`)}
        style={{ width: 92 * s, height: 79 * s, borderRadius: 11 * s, overflow: 'hidden', backgroundColor: '#D9D9D9' }}
      >
        {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.65)']}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 23 * s }}
        />
        <View style={{ position: 'absolute', left: 5 * s, right: 5 * s, bottom: 4 * s }}>
          <Text numberOfLines={1} style={{ color: '#fff', fontSize: 7.5 * s, fontWeight: '700' }}>
            {product.product_name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 1 * s }}>
            <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 6 * s, marginRight: 3 * s }}>
              {product.brand_name}
            </Text>
            <View style={{ backgroundColor: badge.backgroundColor, borderRadius: 8 * s, paddingHorizontal: 5 * s, paddingVertical: 1 * s }}>
              <Text style={{ color: badge.color, fontSize: 5.5 * s, fontWeight: '600' }}>{badge.label}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    )
  }

  const Photo = ({ product, height = 77, width, bottomShade = 0, restock = false }) => {
    const src = imgSource(product.image)
    return (
      <View style={[{ height: height * s, borderRadius: 8 * s, overflow: 'hidden', backgroundColor: '#D9D9D9' }, width ? { width: width * s } : { flex: 1 }]}>
        {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
        {bottomShade > 0 && (
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.5)']}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottomShade * s }}
          />
        )}
        {restock && (
          <View style={[styles.restockRow, { left: 6 * s, right: 6 * s, bottom: 4 * s }]}>
            <Text numberOfLines={1} style={[styles.restockBrand, { fontSize: 5 * s }]}>{product.brand_name}</Text>
            <View style={[styles.restockPill, { height: 6 * s * 1.6, borderRadius: 12 * s, paddingHorizontal: 5 * s }]}>
              <Text style={[styles.restockText, { fontSize: 5 * s }]}>Restock</Text>
            </View>
          </View>
        )}
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20 * s, paddingTop: insets.top + 8 * s, paddingBottom: 70 * s + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.brand, { fontSize: 12 * s }]}>LokaWear</Text>
        </View>
        <Text style={[styles.sectionTitle, { fontSize: 10 * s, marginTop: 4 * s }]}>Halo, {user.name}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cari brand atau produk"
          onPress={() => router.push('/search')}
          style={[styles.search, { height: 22 * s, borderRadius: 10 * s, marginTop: 16 * s, paddingHorizontal: 10 * s }]}
        >
          <View style={{ width: 10 * s, height: 10 * s }}>
            <View style={{ position: 'absolute', left: 0, top: 0, width: 7 * s, height: 7 * s, borderRadius: 4 * s, borderWidth: 1.5 * s, borderColor: '#000' }} />
            <View style={{ position: 'absolute', right: 0, bottom: 0, width: 4 * s, height: 1.5 * s, backgroundColor: '#000', transform: [{ rotate: '45deg' }] }} />
          </View>
        </Pressable>

        {/* Banner statis; foto di-crop sesuai offset di Figma */}
        <View style={{ height: 74 * s, borderRadius: 10 * s, marginTop: 12 * s, overflow: 'hidden' }}>
          <Image
            source={require('../assets/hero-banner.png')}
            style={{ position: 'absolute', width: '100%', height: '312.5%', left: '0.06%', top: '-156.28%' }}
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.52)']}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 15 * s }}
          />
        </View>

        {error && <Text style={[styles.errorText, { fontSize: 8 * s }]}>{error}</Text>}

        {recommended.length > 0 && (
          <>
            <Title>Recommended for You</Title>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginRight: -20 * s }}
              contentContainerStyle={{ gap: 6 * s, paddingRight: 20 * s }}
            >
              {recommended.map((p) => <RecommendedCard key={p.product_id} product={p} />)}
            </ScrollView>
          </>
        )}

        {closingSoon.length > 0 && (
          <>
            <Title>Closing Soon</Title>
            {closingSoon.map((p) => {
              const src = imgSource(p.image)
              return (
                <View key={p.product_id} style={[styles.card, { height: 56 * s, borderRadius: 6 * s, marginBottom: 14 * s, paddingHorizontal: 12 * s }]}>
                  <View style={[styles.thumb, { width: 41 * s, height: 41 * s, borderRadius: 10 * s }]}>
                    {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
                  </View>
                  <View style={{ marginLeft: 10 * s, flex: 1, alignSelf: 'stretch', paddingVertical: 8 * s, justifyContent: 'space-between' }}>
                    <View>
                      <Text numberOfLines={1} style={[styles.cardTitle, { fontSize: 8 * s }]}>{p.product_name}</Text>
                      <Text numberOfLines={1} style={[styles.light, { fontSize: 6 * s }]}>{p.brand_name}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={[styles.priceBold, { fontSize: 6 * s }]}>{rupiah(p.price)}</Text>
                      <View style={[styles.endsPill, { height: 10 * s, borderRadius: 12 * s, paddingHorizontal: 6 * s }]}>
                        <Text style={[styles.endsText, { fontSize: 5 * s }]}>{endsIn(p.po_end)}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              )
            })}
          </>
        )}

        {collections.length > 0 && (
          <>
            <Title>New Collections</Title>
            {collections.map(({ brand, products: brandProducts }) => {
              const featured = brandProducts[0]
              const src = imgSource(featured.image)
              return (
                <Pressable
                  key={brand.brand_id}
                  onPress={() => router.push(`/brand/${brand.brand_id}`)}
                  style={{ height: 88 * s, borderRadius: 10 * s, overflow: 'hidden', backgroundColor: '#D9D9D9', marginBottom: 8 * s }}
                >
                  {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.65)']}
                    style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 28 * s }}
                  />
                  <View style={{ position: 'absolute', left: 10 * s, right: 10 * s, bottom: 5 * s }}>
                    <Text numberOfLines={1} style={{ color: '#fff', fontSize: 9 * s, fontWeight: '700' }}>
                      {featured.product_name}
                    </Text>
                    <Text numberOfLines={1} style={{ color: '#fff', fontSize: 6 * s }}>
                      {brand.brand_name} · {brandProducts.length} products
                    </Text>
                  </View>
                </Pressable>
              )
            })}
          </>
        )}

        {backInStock.length > 0 && (
          <>
            <Title>Back in Stock</Title>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginRight: -20 * s }}
              contentContainerStyle={{ gap: 7 * s, paddingRight: 20 * s }}
            >
              {backInStock.map((p) => <Photo key={p.product_id} product={p} width={90} height={60} bottomShade={22} restock />)}
            </ScrollView>
          </>
        )}

        {upcoming.length > 0 && (
          <>
            <Title>Upcoming Pre-Orders</Title>
            {upcoming.map((p) => (
              <View key={p.product_id} style={[styles.row, { height: 25 * s, borderRadius: 10 * s, marginBottom: 12 * s, paddingHorizontal: 10 * s }]}>
                <Text style={[styles.light, { fontSize: 5 * s, width: 20 * s }]}>{shortMonth(p.po_start)}</Text>
                <Text numberOfLines={1} style={[styles.light, { fontSize: 6 * s, flex: 1 }]}>{p.brand_name}</Text>
                <Pressable
                  onPress={() => Alert.alert('Remind me', 'Fitur pengingat belum tersedia.')}
                  style={[styles.pill, { height: 13 * s, width: 47 * s, borderRadius: 12 * s }]}
                >
                  <Text style={[styles.pillText, { fontSize: 7 * s }]}>Remind me</Text>
                </Pressable>
              </View>
            ))}
          </>
        )}

        {!error && products.length === 0 && (
          <Text style={[styles.empty, { fontSize: 8 * s, marginTop: 24 * s }]}>Belum ada produk.</Text>
        )}
      </ScrollView>

      <BottomNav />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontWeight: '700', color: '#000' },
  sectionTitle: { fontWeight: '600', color: '#000' },
  search: { backgroundColor: '#F7F7F7', alignItems: 'flex-end', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.17, shadowRadius: 4, elevation: 3 },
  priceBold: { fontWeight: '700', color: '#000' },
  endsPill: { backgroundColor: '#FDE6D8', alignItems: 'center', justifyContent: 'center' },
  endsText: { fontWeight: '500', color: ORANGE },
  restockRow: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  restockBrand: { color: '#fff', fontWeight: '300', flex: 1 },
  restockPill: { backgroundColor: '#85DE98', alignItems: 'center', justifyContent: 'center' },
  restockText: { color: '#145522', fontWeight: '500' },
  card: { backgroundColor: '#F7F7F7', flexDirection: 'row', alignItems: 'center', ...shadow },
  thumb: { backgroundColor: '#FDE6D8', overflow: 'hidden', ...shadow },
  cardTitle: { fontWeight: '600', color: '#000' },
  light: { color: '#000', fontWeight: '300' },
  price: { color: '#000', marginTop: 2 },
  row: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', ...shadow },
  pill: { backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center' },
  pillText: { color: '#fff', fontWeight: '600' },
  errorText: { color: '#B91C1C', marginTop: 12, textAlign: 'center' },
  empty: { textAlign: 'center', color: 'rgba(0,0,0,0.5)' },
})
