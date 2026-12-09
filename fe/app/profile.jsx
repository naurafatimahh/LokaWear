import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Screen from '../components/Screen'
import { api } from '../lib/api'
import { clearSession, getSession } from '../lib/auth'
import { ORANGE, shadow, useScale } from '../lib/ui'

// Dipakai semua role. Phone/City di Figma belum ada di tabel users, jadi tidak ditampilkan.
export default function Profile() {
  const s = useScale()
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [error, setError] = useState(null)

  useFocusEffect(useCallback(() => {
    let active = true
    const loadProfile = async () => {
      const session = await getSession()
      if (!session) {
        if (active) setUser(null)
        return
      }

      if (active) {
        setUser(session.user)
        setError(null)
      }

      const response = await api('/api/users/profile', { token: session.token })
      if (active) setUser(response.user)
    }

    loadProfile().catch((e) => {
      if (active) setError(e.message)
    })
    return () => { active = false }
  }, []))

  if (!user) return null

  const Row = ({ k, v }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7 * s, borderBottomWidth: 1, borderColor: '#D9D9D9' }}>
      <Text style={{ fontSize: 7 * s, color: '#756B64' }}>{k}</Text>
      <Text style={{ flexShrink: 1, fontSize: 7 * s, textAlign: 'right' }}>{v}</Text>
    </View>
  )

  return (
    <Screen title="Profile" nav={user.role === 'user'}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * s, marginBottom: 14 * s }}>
        <View style={{ width: 44 * s, height: 44 * s, borderRadius: 22 * s, backgroundColor: '#9B340A', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 24 * s, fontWeight: '700' }}>{user.name[0].toUpperCase()}</Text>
        </View>
        <View>
          <Text style={{ fontSize: 12 * s, fontWeight: '700', color: '#161412' }}>{user.name}</Text>
          <Text style={{ fontSize: 7 * s }}>{user.email}</Text>
        </View>
      </View>
      <View style={[{ marginHorizontal: -6 * s, backgroundColor: '#fff', borderRadius: 10 * s, padding: 10 * s }, shadow]}>
        <Text style={{ fontSize: 10 * s, fontWeight: '700', marginBottom: 4 * s }}>Account details</Text>
        <Row k="Name" v={user.name} />
        <Row k="Email" v={user.email} />
        <Row k="Phone" v={user.phone || '-'} />
        <Row k="City" v={user.city || '-'} />
      </View>
      {error && <Text style={{ color: '#B91C1C', fontSize: 7 * s, marginTop: 8 * s }}>{error}</Text>}
      <Pressable
        onPress={() => router.push('/profile/edit')}
        style={{ borderColor: ORANGE, borderWidth: 1, borderRadius: 10 * s, height: 28 * s, alignItems: 'center', justifyContent: 'center', marginTop: 16 * s }}
      >
        <Text style={{ color: ORANGE, fontSize: 9 * s, fontWeight: '600' }}>Edit Profile</Text>
      </Pressable>
      <Pressable
        onPress={async () => { await clearSession(); router.replace('/login') }}
        style={{ backgroundColor: ORANGE, borderRadius: 10 * s, height: 28 * s, alignItems: 'center', justifyContent: 'center', marginTop: 10 * s }}
      >
        <Text style={{ color: '#fff', fontSize: 9 * s, fontWeight: '600' }}>Logout</Text>
      </Pressable>
    </Screen>
  )
}
