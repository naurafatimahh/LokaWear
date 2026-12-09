import { useEffect, useState } from 'react'
import { Alert, Pressable, Text, TextInput } from 'react-native'
import { useRouter } from 'expo-router'
import Screen from '../../components/Screen'
import { api } from '../../lib/api'
import { saveSession } from '../../lib/auth'
import { ORANGE, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

export default function EditProfile() {
  const s = useScale()
  const router = useRouter()
  const session = useSession()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [profile, setProfile] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!session) return
    let active = true
    setLoadError(null)
    api('/api/users/profile', { token: session.token })
      .then(({ user }) => {
        if (!active) return
        setProfile(user)
        setName(user.name)
        setEmail(user.email)
        setPhone(user.phone ?? '')
        setCity(user.city ?? '')
      })
      .catch((e) => {
        if (active) setLoadError(e.message)
      })
    return () => { active = false }
  }, [session, retry])

  if (!session) return null

  if (!profile) {
    return (
      <Screen title="Edit Profile" nav={session.user.role === 'user'}>
        {loadError
          ? (
            <>
              <Text style={{ color: '#B91C1C', fontSize: 8 * s }}>{loadError}</Text>
              <Pressable onPress={() => setRetry((value) => value + 1)} style={{ marginTop: 10 * s }}>
                <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>Try again</Text>
              </Pressable>
            </>
          )
          : <Text style={{ fontSize: 8 * s }}>Loading profile...</Text>}
      </Screen>
    )
  }

  const save = async () => {
    const updatedName = name.trim()
    if (!updatedName) {
      Alert.alert('Data belum lengkap', 'Nama wajib diisi.')
      return
    }

    setSaving(true)
    try {
      const { user, token } = await api('/api/users/profile', {
        method: 'PUT',
        body: { name: updatedName, phone: phone.trim(), city: city.trim() },
        token: session.token,
      })
      await saveSession({ ...session, token: token ?? session.token, user: { ...session.user, ...user } })
      Alert.alert('Profil diperbarui', 'Perubahan profil berhasil disimpan.', [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (e) {
      Alert.alert('Gagal memperbarui profil', e.message)
    } finally {
      setSaving(false)
    }
  }

  const label = { fontSize: 8 * s, marginBottom: 4 * s, marginTop: 10 * s, color: '#756B64' }
  const input = {
    height: 34 * s,
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 8 * s,
    paddingHorizontal: 10 * s,
    backgroundColor: '#fff',
    fontSize: 8 * s,
    color: '#161412',
  }

  return (
    <Screen title="Edit Profile" nav={session.user.role === 'user'}>
      <Text style={label}>Name</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        maxLength={100}
        style={input}
      />
      <Text style={label}>Email</Text>
      <TextInput
        value={email}
        editable={false}
        selectTextOnFocus={false}
        style={[input, { backgroundColor: '#F0EEEB', color: '#756B64' }]}
      />
      <Text style={label}>Phone</Text>
      <TextInput
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        maxLength={30}
        placeholder="Enter your phone number"
        style={input}
      />
      <Text style={label}>City</Text>
      <TextInput
        value={city}
        onChangeText={setCity}
        autoCapitalize="words"
        maxLength={100}
        placeholder="Enter your city"
        style={input}
      />
      <Pressable
        disabled={saving}
        onPress={save}
        style={{ backgroundColor: ORANGE, borderRadius: 10 * s, height: 32 * s, alignItems: 'center', justifyContent: 'center', marginTop: 18 * s, opacity: saving ? 0.65 : 1 }}
      >
        <Text style={{ color: '#fff', fontSize: 9 * s, fontWeight: '600' }}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Text>
      </Pressable>
    </Screen>
  )
}
