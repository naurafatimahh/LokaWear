import { useEffect, useState } from 'react'
import { Alert, Image, Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Screen, { BRAND_TABS } from '../../components/Screen'
import { api } from '../../lib/api'
import { clearSession } from '../../lib/auth'
import { imgSource, ORANGE, shadow, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

export default function TokoAccount() {
  const s = useScale()
  const router = useRouter()
  const session = useSession()
  const [brand, setBrand] = useState(null)

  useEffect(() => {
    if (session) {
      api('/api/brands/mine', { token: session.token })
        .then((r) => setBrand(r.data.brands[0] ?? null))
        .catch((e) => Alert.alert('Gagal memuat toko', e.message))
    }
  }, [session])

  const card = [{ backgroundColor: '#fff', borderRadius: 7 * s, padding: 10 * s, marginBottom: 10 * s }, shadow]
  const logo = imgSource(brand?.logo)
  const Social = ({ name, url }) => (
    <View style={[...card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 * s }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 8 * s }}>{name}</Text>
        {url && <Text numberOfLines={1} style={{ fontSize: 6 * s, fontWeight: '300' }}>{url}</Text>}
      </View>
      <Pressable
        disabled={!!url}
        onPress={() => router.push('/toko/edit')}
        style={{ borderRadius: 8 * s, paddingHorizontal: 7 * s, paddingVertical: 3 * s, backgroundColor: url ? '#85DE98' : '#FFE8E8' }}
      >
        <Text style={{ fontSize: 6 * s, color: url ? '#145522' : '#991B1B' }}>{url ? 'Terhubung' : 'Hubungkan'}</Text>
      </Pressable>
    </View>
  )

  return (
    <Screen title="Toko" back={false} tabs={BRAND_TABS}>
      <View style={[...card, { flexDirection: 'row', alignItems: 'center', padding: 8 * s }]}>
        <View style={{ width: 30 * s, height: 30 * s, borderRadius: 18 * s, backgroundColor: '#E9B28C', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {logo
            ? <Image source={logo} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            : <Text style={{ fontSize: 11 * s, color: '#fff', fontWeight: '700' }}>{(brand?.brand_name ?? session?.user.name ?? 'T').slice(0, 1).toUpperCase()}</Text>}
        </View>
        <View style={{ flex: 1, marginLeft: 9 * s }}>
          <Text numberOfLines={1} style={{ fontSize: 8 * s, fontWeight: '500' }}>{brand?.brand_name ?? session?.user.name}</Text>
          <Text style={{ fontSize: 6 * s, fontWeight: '300' }}>{brand?.instagram_url ? `@${brand.instagram_url.replace(/\/+$/, '').split('/').pop()}` : 'Akun toko'}</Text>
        </View>
        <Pressable onPress={() => router.push('/toko/edit')} hitSlop={8}>
          <Text style={{ fontSize: 8 * s, color: ORANGE }}>Edit</Text>
        </Pressable>
      </View>

      <Text style={{ fontSize: 8 * s, marginTop: 7 * s, marginBottom: 6 * s }}>Media Sosial Toko</Text>
      <Social name="Instagram" url={brand?.instagram_url} />
      <Social name="TikTok" url={brand?.tiktok_url} />
      <Social name="Website" url={brand?.website_url} />

      <View style={[...card, { paddingVertical: 5 * s, marginTop: 7 * s }]}>
        {['Pengaturan', 'Bantuan penjual'].map((label, index) => (
          <View key={label} style={{ minHeight: 21 * s, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: index === 0 ? 0.5 : 0, borderColor: '#D8D0CB' }}>
            <Text style={{ fontSize: 7 * s }}>{label}</Text>
            <Text style={{ fontSize: 8 * s, color: '#444' }}>›</Text>
          </View>
        ))}
      </View>

      <Pressable
        onPress={async () => { await clearSession(); router.replace('/login') }}
        style={{ borderWidth: 0.7, borderColor: ORANGE, borderRadius: 6 * s, height: 25 * s, alignItems: 'center', justifyContent: 'center', marginTop: 10 * s }}
      >
        <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '500' }}>Logout</Text>
      </Pressable>
    </Screen>
  )
}
