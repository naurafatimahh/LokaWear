import { useEffect, useState } from 'react'
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BG, useScale } from '../lib/ui'

// Ikon navbar diekspor dari Figma (assets/nav).
const ICON = {
  home: require('../assets/nav/home.png'),
  wishlist: require('../assets/nav/wishlist.png'),
  bell: require('../assets/nav/bell.png'),
  profile: require('../assets/nav/profile-thin.png'),
  tHome: require('../assets/nav/t-home.png'),
  tBox: require('../assets/nav/t-box.png'),
  tPlus: require('../assets/nav/t-plus.png'),
  tStore: require('../assets/nav/t-store.png'),
}

// [ikon, rute]. Navbar user = pil peach melayang; brand/admin = bar penuh di dasar layar.
export const USER_TABS = [[ICON.home, '/home'], [ICON.wishlist, '/wishlist'], [ICON.bell, '/notifications'], [ICON.profile, '/profile']]
export const BRAND_TABS = [[ICON.tHome, '/home'], [ICON.tBox, '/toko/products'], [ICON.tPlus, '/toko/form'], [ICON.tStore, '/toko/account']]
export const ADMIN_TABS = [[ICON.tHome, '/home'], [ICON.tBox, '/admin/products'], [ICON.profile, '/admin/users'], [ICON.tStore, '/admin/brands']]

export function BottomNav({ tabs = USER_TABS }) {
  const s = useScale()
  const router = useRouter()
  const full = tabs !== USER_TABS
  const bottom = useSafeAreaInsets().bottom // jangan menimpa tombol navigasi bawaan HP
  return (
    <View
      style={[
        styles.nav,
        full
          ? { left: 0, right: 0, bottom: 0, height: 37 * s + bottom, paddingBottom: bottom, backgroundColor: '#FAF7F2', borderTopWidth: 1, borderColor: '#E0DBD8', paddingHorizontal: 19 * s }
          : { left: 18 * s, right: 18 * s, bottom: 16 * s + bottom, height: 36 * s, borderRadius: 14 * s, backgroundColor: '#FDE6D8', paddingHorizontal: 14 * s, ...styles.pillShadow },
      ]}
    >
      {tabs.map(([icon, path]) => (
        <Pressable key={path} onPress={() => router.navigate(path)} hitSlop={8}>
          <Image
            source={icon}
            resizeMode="contain"
            style={{ width: 18 * s, height: 18 * s, tintColor: full && icon === ICON.profile ? '#000' : undefined }}
          />
        </Pressable>
      ))}
    </View>
  )
}

// Kerangka layar: tombol kembali, judul, konten scroll, navbar bawah, dan penanganan keyboard.
// `back={false}` untuk halaman tab; `eyebrow` = teks kecil abu-abu di atas judul (gaya admin/toko).
export default function Screen({ title, subtitle, eyebrow, right, back = true, nav = true, tabs = USER_TABS, children }) {
  const s = useScale()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [typing, setTyping] = useState(false)

  // Navbar disembunyikan saat keyboard terbuka agar tidak menutupi field.
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const b = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => { a.remove(); b.remove() }
  }, [])

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar style="dark" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20 * s, paddingTop: insets.top + 8 * s, paddingBottom: (nav ? 70 : 30) * s + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {back && (
          <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Kembali" style={{ marginLeft: -6 * s }}>
            <Text style={{ fontSize: 16 * s, color: '#000' }}>←</Text>
          </Pressable>
        )}
        {eyebrow && <Text style={{ fontSize: 8 * s, fontWeight: '700', color: 'rgba(0,0,0,0.5)' }}>{eyebrow}</Text>}
        <View style={[styles.titleRow, { marginBottom: 12 * s }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14 * s, fontWeight: '700', color: '#000' }}>{title}</Text>
            {subtitle && <Text style={{ fontSize: 8 * s, color: '#6E6157', marginTop: 2 * s }}>{subtitle}</Text>}
          </View>
          {right}
        </View>
        {children}
      </ScrollView>
      {nav && !typing && <BottomNav tabs={tabs} />}
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  nav: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pillShadow: { shadowColor: '#4D1F0A', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
})
