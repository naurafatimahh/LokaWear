import { useEffect, useState } from 'react'
import { Alert, Image, Platform, Pressable, Text, TextInput, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as FileSystem from 'expo-file-system/legacy'
import { useRouter } from 'expo-router'
import Screen, { BRAND_TABS } from '../../components/Screen'
import { api, API_URL } from '../../lib/api'
import { imgSource, ORANGE, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

const EMPTY_BRAND = {
  brand_name: '',
  city: '',
  description: '',
  logo: '',
  instagram_url: '',
  tiktok_url: '',
  website_url: '',
}

export default function EditToko() {
  const s = useScale()
  const router = useRouter()
  const session = useSession()
  const [brand, setBrand] = useState(EMPTY_BRAND)
  const [brandId, setBrandId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [imageMethod, setImageMethod] = useState('link')
  const [pickedImage, setPickedImage] = useState(null)

  useEffect(() => {
    if (!session) return
    api('/api/brands/mine', { token: session.token })
      .then(({ data }) => {
        const current = data.brands[0]
        if (!current) {
          Alert.alert('Brand tidak ditemukan', 'Akun ini belum memiliki data toko.')
          return
        }
        setBrandId(current.brand_id)
        setBrand({
          brand_name: current.brand_name ?? '',
          city: current.city ?? '',
          description: current.description ?? '',
          logo: current.logo ?? '',
          instagram_url: current.instagram_url ?? '',
          tiktok_url: current.tiktok_url ?? '',
          website_url: current.website_url ?? '',
        })
        if (current.logo?.startsWith('/uploads/products/')) setImageMethod('gallery')
      })
      .catch((e) => Alert.alert('Gagal memuat toko', e.message))
  }, [session])

  const set = (key) => (value) => setBrand((current) => ({ ...current, [key]: value }))
  const chooseImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      })
      if (!result.canceled && result.assets?.[0]) setPickedImage(result.assets[0])
    } catch (e) {
      Alert.alert('Gagal memilih foto', e.message)
    }
  }
  const chooseImageMethod = (method) => {
    if (method === imageMethod) return
    setImageMethod(method)
    setPickedImage(null)
    set('logo')('')
  }

  const uploadLogo = async () => {
    const extension = pickedImage.fileName?.split('.').pop()?.toLowerCase()
    const type = pickedImage.mimeType || ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[extension] || 'image/jpeg')
    if (Platform.OS === 'web') {
      const formData = new FormData()
      formData.append('image', pickedImage.file || {
        uri: pickedImage.uri,
        name: pickedImage.fileName || `brand-logo.${type.split('/')[1]}`,
        type,
      })
      const response = await api('/api/products/upload-image', {
        method: 'POST',
        body: formData,
        token: session.token,
      })
      return response.image
    }

    const response = await FileSystem.uploadAsync(`${API_URL.replace(/\/$/, '')}/api/products/upload-image`, pickedImage.uri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'image',
      mimeType: type,
      headers: { Authorization: `Bearer ${session.token}` },
    })
    const result = JSON.parse(response.body)
    if (response.status < 200 || response.status >= 300) {
      throw new Error(result.message || 'Gagal mengunggah logo toko')
    }
    return result.image
  }

  const fieldStyle = {
    minHeight: 27 * s,
    borderRadius: 5 * s,
    borderWidth: 0.6,
    borderColor: '#B9ADA6',
    backgroundColor: '#fff',
    paddingHorizontal: 8 * s,
    paddingVertical: 5 * s,
    fontSize: 8 * s,
    color: '#000',
  }
  const fields = [
    ['brand_name', 'Nama toko'],
    ['city', 'Kota'],
    ['description', 'Deskripsi toko'],
    ['logo', 'Link logo'],
    ['instagram_url', 'Link Instagram'],
    ['tiktok_url', 'Link TikTok'],
    ['website_url', 'Website'],
  ]

  const save = async () => {
    if (saving || !brandId) return
    if (!brand.brand_name.trim()) {
      Alert.alert('Nama toko wajib diisi')
      return
    }
    if (pickedImage?.fileSize > 5 * 1024 * 1024) {
      Alert.alert('Foto terlalu besar', 'Ukuran foto maksimal 5 MB.')
      return
    }

    setSaving(true)
    try {
      const logo = imageMethod === 'gallery' && pickedImage ? await uploadLogo() : brand.logo
      await api(`/api/brands/${brandId}`, {
        method: 'PUT',
        body: { ...brand, brand_name: brand.brand_name.trim(), logo },
        token: session.token,
      })
      router.replace('/toko/account')
    } catch (e) {
      Alert.alert('Gagal menyimpan toko', e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen title="Edit toko" tabs={BRAND_TABS}>
      <Text style={{ fontSize: 8 * s, marginBottom: 5 * s }}>Foto profil toko</Text>
      <View style={{ flexDirection: 'row', gap: 7 * s, marginBottom: 8 * s }}>
        {[
          ['link', 'Link gambar'],
          ['gallery', 'Galeri'],
        ].map(([method, title]) => (
          <Pressable
            key={method}
            onPress={() => chooseImageMethod(method)}
            style={{ flex: 1, minHeight: 25 * s, borderRadius: 5 * s, borderWidth: 1, borderColor: ORANGE, backgroundColor: imageMethod === method ? ORANGE : '#fff', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: imageMethod === method ? '#fff' : ORANGE, fontSize: 8 * s, fontWeight: '600' }}>{title}</Text>
          </Pressable>
        ))}
      </View>
      {imageMethod === 'link' ? (
        <TextInput
          value={brand.logo}
          onChangeText={set('logo')}
          placeholder="Link logo"
          placeholderTextColor="#8A817B"
          autoCapitalize="none"
          keyboardType="url"
          style={[fieldStyle, { marginBottom: 9 * s }]}
        />
      ) : (
        <Pressable
          onPress={chooseImage}
          style={{ minHeight: 28 * s, borderRadius: 5 * s, borderWidth: 1, borderColor: ORANGE, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 8 * s }}
        >
          <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>{pickedImage ? 'Pilih foto lain dari galeri' : 'Pilih foto dari galeri'}</Text>
        </Pressable>
      )}
      {(pickedImage || imgSource(brand.logo)) && (
        <Image
          source={pickedImage ? { uri: pickedImage.uri } : imgSource(brand.logo)}
          resizeMode="cover"
          style={{ width: 56 * s, height: 56 * s, borderRadius: 8 * s, marginBottom: 8 * s, backgroundColor: '#FDE6D8' }}
        />
      )}
      {fields.map(([key, title]) => (
        key === 'logo' ? null :
        <TextInput
          key={key}
          value={brand[key]}
          onChangeText={set(key)}
          placeholder={title}
          placeholderTextColor="#8A817B"
          autoCapitalize={key.includes('url') ? 'none' : 'sentences'}
          multiline={key === 'description'}
          style={[fieldStyle, { marginBottom: 9 * s }, key === 'description' && { minHeight: 70 * s, textAlignVertical: 'top' }]}
        />
      ))}
      <Pressable
        onPress={save}
        disabled={saving || !brandId}
        style={{ backgroundColor: ORANGE, opacity: saving || !brandId ? 0.7 : 1, borderRadius: 8 * s, minHeight: 29 * s, alignItems: 'center', justifyContent: 'center', marginTop: 5 * s }}
      >
        <Text style={{ color: '#fff', fontSize: 9 * s, fontWeight: '600' }}>{saving ? 'Menyimpan...' : 'Simpan perubahan'}</Text>
      </Pressable>
    </Screen>
  )
}
