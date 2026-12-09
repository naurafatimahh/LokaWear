import { useCallback, useState } from 'react'
import { Alert, Pressable, Text, TextInput, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Screen, { ADMIN_TABS } from './Screen'
import { ORANGE, shadow, useScale } from '../lib/ui'
import { useSession } from '../lib/useSession'

// Daftar kelola admin: cari + kartu dengan tombol aksi. `load(token)` mengembalikan baris
// { id, title, sub, badge, actions: [{ label, primary, run }] }; run() boleh async, daftar dimuat ulang sesudahnya.
export default function AdminList({ title, placeholder, load }) {
  const s = useScale()
  const session = useSession()
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    if (!session) return
    setError(null)
    load(session.token).then(setRows).catch((e) => setError(e.message))
  }, [session, load])
  useFocusEffect(reload)

  const run = async (a) => {
    try {
      await a.run()
      reload()
    } catch (e) {
      Alert.alert('Gagal', e.message)
    }
  }

  const term = q.trim().toLowerCase()
  const shown = rows.filter((r) => `${r.title} ${r.sub ?? ''} ${r.search ?? ''}`.toLowerCase().includes(term))

  return (
    <Screen title={title} eyebrow="LokaWear" back={false} tabs={ADMIN_TABS}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={placeholder}
        placeholderTextColor="#756B64"
        style={{ backgroundColor: '#F7F7F7', borderRadius: 5 * s, height: 22 * s, paddingHorizontal: 8 * s, fontSize: 8 * s, marginBottom: 14 * s, ...shadow }}
      />
      {error && <Text style={{ color: '#B91C1C', fontSize: 8 * s }}>{error}</Text>}
      {shown.map((r) => (
        <View key={r.id} style={[{ backgroundColor: '#F7F7F7', borderWidth: 1, borderColor: 'rgba(194,65,12,0.2)', borderRadius: 4 * s, padding: 8 * s, marginBottom: 12 * s }, shadow]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontSize: 8 * s, fontWeight: '600' }}>{r.title}</Text>
              {r.sub && <Text numberOfLines={1} style={{ fontSize: 6 * s, color: 'rgba(0,0,0,0.5)' }}>{r.sub}</Text>}
            </View>
            {r.badge && <Text style={{ fontSize: 6 * s, fontWeight: '600', color: r.badge.fg ?? ORANGE, backgroundColor: r.badge.bg ?? '#FDE6D8', borderRadius: 6 * s, overflow: 'hidden', paddingHorizontal: 8 * s, paddingVertical: 2 * s }}>{r.badge.label ?? r.badge}</Text>}
          </View>
          <View style={{ flexDirection: 'row', gap: 6 * s, marginTop: 8 * s }}>
            {r.actions.map((a) => (
              <Pressable
                key={a.label}
                onPress={() => run(a)}
                style={{ borderWidth: 1, borderColor: ORANGE, borderRadius: 5 * s, height: 20 * s, paddingHorizontal: 12 * s, alignItems: 'center', justifyContent: 'center', backgroundColor: a.primary ? ORANGE : '#fff' }}
              >
                <Text style={{ fontSize: 7 * s, fontWeight: '600', color: a.primary ? '#fff' : ORANGE }}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      {!error && shown.length === 0 && <Text style={{ fontSize: 8 * s, textAlign: 'center', color: '#6E6157' }}>Tidak ada data.</Text>}
    </Screen>
  )
}

// Konfirmasi lalu jalankan aksi yang tidak bisa dibatalkan (promise selesai setelah user memilih).
export const confirm = (message, run) =>
  new Promise((resolve) =>
    Alert.alert('Konfirmasi', message, [
      { text: 'Batal', style: 'cancel', onPress: resolve },
      { text: 'Ya', style: 'destructive', onPress: () => Promise.resolve(run()).then(resolve, (e) => { Alert.alert('Gagal', e.message); resolve() }) },
    ])
  )
