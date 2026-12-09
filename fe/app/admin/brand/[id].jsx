import { useEffect, useState } from 'react'
import { Alert, Image, Pressable, Text, TextInput, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import Screen, { ADMIN_TABS } from '../../../components/Screen'
import { api } from '../../../lib/api'
import { imgSource, ORANGE, useScale } from '../../../lib/ui'
import { useSession } from '../../../lib/useSession'

export default function VerifyBrand() {
  const s = useScale()
  const router = useRouter()
  const { id } = useLocalSearchParams()
  const session = useSession()
  const [brand, setBrand] = useState(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!session) return
    api(`/api/brands/${id}/admin`, { token: session.token })
      .then(({ data }) => {
        setBrand(data)
        setNote(data.verification_note ?? '')
      })
      .catch((e) => Alert.alert('Gagal memuat brand', e.message))
  }, [id, session])

  const verify = async (status) => {
    if (saving || !brand) return
    if (status === 'rejected' && !note.trim()) {
      Alert.alert('Keterangan wajib diisi', 'Tuliskan alasan sebelum menolak brand.')
      return
    }

    setSaving(true)
    try {
      await api(`/api/brands/${id}/verify`, {
        method: 'PATCH',
        token: session.token,
        body: { status, note },
      })
      router.back()
    } catch (e) {
      Alert.alert('Gagal memperbarui verifikasi', e.message)
    } finally {
      setSaving(false)
    }
  }

  const fieldLabel = { fontSize: 7 * s, fontWeight: '600', marginBottom: 3 * s, color: '#3D342F' }
  const infoField = { backgroundColor: '#fff', borderWidth: 0.6, borderColor: '#E8B99D', borderRadius: 5 * s, minHeight: 25 * s, paddingHorizontal: 8 * s, paddingVertical: 5 * s, fontSize: 8 * s, color: '#332820' }
  const logo = imgSource(brand?.logo)

  return (
    <Screen title="Verifikasi Brand" nav={false} tabs={ADMIN_TABS}>
      {!brand ? (
        <Text style={{ fontSize: 8 * s, color: '#6E6157' }}>Memuat data brand...</Text>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 13 * s }}>
            <View style={{ width: 31 * s, height: 31 * s, borderRadius: 20 * s, backgroundColor: '#E9B28C', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {logo
                ? <Image source={logo} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                : <Text style={{ fontSize: 11 * s, color: '#fff', fontWeight: '700' }}>{brand.brand_name.slice(0, 1).toUpperCase()}</Text>}
            </View>
            <View style={{ marginLeft: 9 * s }}>
              <Text style={{ fontSize: 9 * s, fontWeight: '600' }}>{brand.brand_name}</Text>
              <Text style={{ fontSize: 6 * s, color: '#756B64' }}>{brand.city || 'Kota belum diisi'}</Text>
            </View>
          </View>

          <Text style={fieldLabel}>Pemilik</Text>
          <Text style={[infoField, { marginBottom: 9 * s }]}>{brand.owner_name} · {brand.owner_email}</Text>

          <Text style={fieldLabel}>Instagram</Text>
          <Text style={[infoField, { marginBottom: 9 * s }]}>{brand.instagram_url || 'Belum dicantumkan'}</Text>

          <Text style={fieldLabel}>TikTok</Text>
          <Text style={[infoField, { marginBottom: 9 * s }]}>{brand.tiktok_url || 'Belum dicantumkan'}</Text>

          <Text style={fieldLabel}>Website</Text>
          <Text style={[infoField, { marginBottom: 9 * s }]}>{brand.website_url || 'Belum dicantumkan'}</Text>

          <Text style={fieldLabel}>Deskripsi brand</Text>
          <Text style={[infoField, { minHeight: 48 * s, marginBottom: 9 * s }]}>{brand.description || 'Belum ada deskripsi.'}</Text>

          <Text style={fieldLabel}>Keterangan verifikasi</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            editable={brand.verification_status === 'pending'}
            multiline
            maxLength={1000}
            placeholder="Tuliskan alasan jika brand ditolak"
            placeholderTextColor="#8A817B"
            style={[infoField, { minHeight: 70 * s, textAlignVertical: 'top', marginBottom: 13 * s }]}
          />
          {brand.verification_status === 'verified' ? (
            <Text style={{ fontSize: 8 * s, color: '#166534', textAlign: 'center' }}>Brand sudah terverifikasi.</Text>
          ) : (
            <View style={{ flexDirection: 'row', gap: 9 * s }}>
              {brand.verification_status !== 'rejected' && (
                <Pressable
                  onPress={() => verify('rejected')}
                  disabled={saving}
                  style={{ flex: 1, minHeight: 28 * s, borderWidth: 1, borderColor: ORANGE, borderRadius: 5 * s, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', opacity: saving ? 0.6 : 1 }}
                >
                  <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>{saving ? 'Menyimpan...' : 'Tolak'}</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => verify('verified')}
                disabled={saving}
                style={{ flex: 1, minHeight: 28 * s, borderRadius: 5 * s, alignItems: 'center', justifyContent: 'center', backgroundColor: ORANGE, opacity: saving ? 0.6 : 1 }}
              >
                <Text style={{ color: '#fff', fontSize: 8 * s, fontWeight: '600' }}>{saving ? 'Menyimpan...' : 'Setujui'}</Text>
              </Pressable>
            </View>
          )}
        </>
      )}
    </Screen>
  )
}
