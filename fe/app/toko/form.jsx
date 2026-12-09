import { useEffect, useState } from 'react'
import { Alert, Image, Platform, Pressable, Text, TextInput, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import * as FileSystem from 'expo-file-system/legacy'
import { useLocalSearchParams, useRouter } from 'expo-router'
import Screen, { BRAND_TABS } from '../../components/Screen'
import { api, API_URL } from '../../lib/api'
import { imgSource, ORANGE, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

const STATUSES = [
  ['Ready Stock', 'available'],
  ['Pre-Order', 'pre_order'],
  ['Coming soon', 'coming_soon'],
  ['Restock', 'restock'],
  ['Sold Out', 'sold_out'],
]
const day = (d) => (d ? String(d).slice(0, 10) : '')
const toDate = (value) => {
  if (!value) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return today
  }
  const [year, month, date] = value.split('-').map(Number)
  return new Date(year, month - 1, date)
}
const toDateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const displayDate = (value) => value ? value.split('-').reverse().join('/') : 'Pilih tanggal'
const nextDate = () => {
  const date = toDate()
  date.setDate(date.getDate() + 1)
  return date
}

// Tambah produk (tanpa ?id) atau edit produk (?id=...). Tanggal: YYYY-MM-DD.
export default function TokoForm() {
  const s = useScale()
  const router = useRouter()
  const { id } = useLocalSearchParams()
  const session = useSession()
  const [f, setF] = useState({ product_name: '', category: '', description: '', price: '', image: '', instagram_url: '', tiktok_url: '', status: 'available', po_start: '', po_end: '' })
  const [imageMethod, setImageMethod] = useState('link')
  const [pickedImage, setPickedImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [activeDate, setActiveDate] = useState(null)
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }))
  const selectStatus = (status) => {
    setActiveDate(null)
    setF((o) => ({
      ...o,
      status,
      po_start: ['pre_order', 'coming_soon'].includes(status) ? o.po_start : '',
      po_end: status === 'pre_order' ? o.po_end : '',
    }))
  }
  const selectScheduleDate = (field, date) => {
    const value = toDateString(date)
    setF((o) => ({
      ...o,
      [field]: value,
      ...(field === 'po_start' && o.po_end && o.po_end < value ? { po_end: '' } : {}),
    }))
  }

  useEffect(() => {
    if (!id) return
    api(`/api/products/${id}`).then(({ data: p }) =>
      setF({ product_name: p.product_name, category: p.category ?? '', description: p.description ?? '', price: String(Math.round(p.price)), image: p.image ?? '', instagram_url: p.instagram_url ?? '', tiktok_url: p.tiktok_url ?? '', status: p.status, po_start: day(p.po_start), po_end: day(p.po_end) })
    ).catch((e) => Alert.alert('Gagal', e.message))
  }, [id])

  useEffect(() => {
    if (!id || !f.image) return
    setImageMethod(f.image.startsWith('/uploads/products/') ? 'gallery' : 'link')
  }, [f.image, id])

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
    set('image')('')
  }

  const openDatePicker = (field) => {
    if (field === 'po_end' && !f.po_start) {
      Alert.alert('Pilih tanggal buka PO', 'Tentukan tanggal buka PO sebelum memilih tanggal tutup.')
      return
    }

    const minimumDate = field === 'po_end'
      ? toDate(f.po_start)
      : f.status === 'coming_soon' ? nextDate() : toDate()

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toDate(f[field]),
        mode: 'date',
        display: 'calendar',
        minimumDate,
        onChange: (event, selectedDate) => {
          if (event.type === 'set' && selectedDate) selectScheduleDate(field, selectedDate)
        },
      })
    } else {
      setActiveDate(field)
    }
  }

  const save = async () => {
    if (saving) return
    setSaving(true)
    try {
      const today = toDateString(new Date())
      if (f.status === 'pre_order') {
        if (!f.po_start || !f.po_end) throw new Error('Pilih tanggal buka dan tutup PO terlebih dahulu.')
        if (f.po_start < today) throw new Error('Tanggal buka PO tidak boleh sebelum hari ini.')
        if (f.po_end < f.po_start) throw new Error('Tanggal tutup PO tidak boleh sebelum tanggal buka PO.')
      }
      if (f.status === 'coming_soon') {
        if (!f.po_start || f.po_start <= today) throw new Error('Tanggal rilis Coming Soon harus setelah hari ini.')
      }

      if (pickedImage?.fileSize > 5 * 1024 * 1024) {
        throw new Error('Ukuran foto maksimal 5 MB')
      }

      let brandId
      if (!id) {
        const { data } = await api('/api/brands/mine', { token: session.token })
        if (!data.brands[0]) {
          Alert.alert('Belum ada brand', 'Buat brand dulu sebelum menambah produk.')
          return
        }
        brandId = data.brands[0].brand_id
      }

      let image = f.image
      if (imageMethod === 'gallery' && pickedImage) {
        const extension = pickedImage.fileName?.split('.').pop()?.toLowerCase()
        const type = pickedImage.mimeType || ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[extension] || 'image/jpeg')
        let uploadData
        if (Platform.OS === 'web') {
          const formData = new FormData()
          formData.append('image', pickedImage.file || {
            uri: pickedImage.uri,
            name: pickedImage.fileName || `product.${type.split('/')[1]}`,
            type,
          })
          const response = await api('/api/products/upload-image', {
            method: 'POST',
            body: formData,
            token: session.token,
          })
          uploadData = response
        } else {
          const response = await FileSystem.uploadAsync(`${API_URL.replace(/\/$/, '')}/api/products/upload-image`, pickedImage.uri, {
            httpMethod: 'POST',
            uploadType: FileSystem.FileSystemUploadType.MULTIPART,
            fieldName: 'image',
            mimeType: type,
            headers: { Authorization: `Bearer ${session.token}` },
          })
          uploadData = JSON.parse(response.body)
          if (response.status < 200 || response.status >= 300) {
            throw new Error(uploadData.message || 'Gagal mengunggah foto produk')
          }
        }
        image = uploadData.image
      }

      const body = {
        ...f,
        image,
        price: Number(f.price),
        po_start: ['pre_order', 'coming_soon'].includes(f.status) ? f.po_start || undefined : undefined,
        po_end: f.status === 'pre_order' ? f.po_end || undefined : undefined,
      }
      if (id) {
        await api(`/api/products/${id}`, { method: 'PUT', body, token: session.token })
      } else {
        await api('/api/products', { method: 'POST', body: { ...body, brand_id: brandId }, token: session.token })
      }
      router.replace('/toko/products')
    } catch (e) {
      Alert.alert('Gagal', e.message)
    } finally {
      setSaving(false)
    }
  }

  const label = { fontSize: 8 * s, marginBottom: 4 * s, marginTop: 8 * s }
  const input = { backgroundColor: '#fff', borderWidth: 1, borderColor: ORANGE, borderRadius: 5 * s, paddingHorizontal: 8 * s, height: 24 * s, fontSize: 8 * s, color: '#000', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 2 }
  const imagePreview = pickedImage ? { uri: pickedImage.uri } : imgSource(f.image)
  // TextInput ditulis langsung (bukan komponen di dalam render) agar tidak remount & keyboard tidak tertutup tiap ketikan.
  return (
    <Screen title={id ? 'Edit produk' : 'Tambah produk'} back={false} tabs={BRAND_TABS}>
      <Text style={label}>Foto produk</Text>
      <View style={{ flexDirection: 'row', gap: 8 * s }}>
        {[
          ['link', 'Link gambar'],
          ['gallery', 'Galeri'],
        ].map(([method, title]) => (
          <Pressable
            key={method}
            onPress={() => chooseImageMethod(method)}
            style={{ flex: 1, minHeight: 24 * s, borderRadius: 6 * s, borderWidth: 1, borderColor: ORANGE, backgroundColor: imageMethod === method ? ORANGE : '#fff', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: imageMethod === method ? '#fff' : ORANGE, fontSize: 8 * s, fontWeight: '600' }}>{title}</Text>
          </Pressable>
        ))}
      </View>
      {imageMethod === 'link' ? (
        <>
          <Text style={label}>Link foto produk (https://...)</Text>
          <TextInput value={f.image} onChangeText={set('image')} autoCapitalize="none" keyboardType="url" style={input} />
          {imagePreview && <Image source={imagePreview} resizeMode="cover" style={{ width: '100%', height: 100 * s, borderRadius: 6 * s, marginTop: 6 * s }} />}
        </>
      ) : (
        <>
          <Pressable onPress={chooseImage} style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: ORANGE, borderRadius: 6 * s, minHeight: 28 * s, alignItems: 'center', justifyContent: 'center', marginTop: 8 * s }}>
            <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>{pickedImage ? 'Pilih foto lain dari galeri' : 'Pilih foto dari galeri'}</Text>
          </Pressable>
          {imagePreview && <Image source={imagePreview} resizeMode="cover" style={{ width: '100%', height: 100 * s, borderRadius: 6 * s, marginTop: 6 * s }} />}
        </>
      )}
      <Text style={label}>Nama Produk</Text>
      <TextInput value={f.product_name} onChangeText={set('product_name')} style={input} />
      <View style={{ flexDirection: 'row', gap: 8 * s }}>
        <View style={{ flex: 1 }}>
          <Text style={label}>Kategori</Text>
          <TextInput value={f.category} onChangeText={set('category')} style={input} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={label}>Kisaran harga (Rp)</Text>
          <TextInput value={f.price} onChangeText={set('price')} keyboardType="numeric" style={input} />
        </View>
      </View>
      <Text style={label}>Deskripsi</Text>
      <TextInput value={f.description} onChangeText={set('description')} multiline style={[input, { height: 66 * s, paddingTop: 6 * s, textAlignVertical: 'top' }]} />
      <Text style={label}>Media sosial / tautan produk</Text>
      <TextInput value={f.instagram_url} onChangeText={set('instagram_url')} placeholder="Link Instagram" autoCapitalize="none" keyboardType="url" style={input} />
      <TextInput value={f.tiktok_url} onChangeText={set('tiktok_url')} placeholder="Link TikTok" autoCapitalize="none" keyboardType="url" style={[input, { marginTop: 6 * s }]} />
      <Text style={label}>Status produk</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 * s }}>
        {STATUSES.map(([name, value]) => (
          <Pressable
            key={value}
            onPress={() => selectStatus(value)}
            style={{ width: '31%', minHeight: 22 * s, borderRadius: 10 * s, alignItems: 'center', justifyContent: 'center', backgroundColor: f.status === value ? ORANGE : '#FDBA9B' }}
          >
            <Text style={{ color: '#fff', fontSize: 7 * s, fontWeight: '600' }}>{name}</Text>
          </Pressable>
        ))}
      </View>
      {f.status === 'pre_order' && (
        <>
          <Text style={label}>Jadwal pre-order</Text>
          <View style={{ flexDirection: 'row', gap: 8 * s }}>
            {[
              ['po_start', 'Buka PO'],
              ['po_end', 'Tutup PO'],
            ].map(([field, title]) => (
              <View key={field} style={{ flex: 1 }}>
                <Text style={{ fontSize: 8 * s, marginBottom: 3 * s }}>{title}</Text>
                {Platform.OS === 'web' ? (
                  <TextInput
                    value={f[field]}
                    onChangeText={(value) => setF((o) => ({
                      ...o,
                      [field]: value,
                      ...(field === 'po_start' && o.po_end && o.po_end < value ? { po_end: '' } : {}),
                    }))}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#999"
                    style={input}
                  />
                ) : (
                  <Pressable
                    onPress={() => openDatePicker(field)}
                    disabled={field === 'po_end' && !f.po_start}
                    style={[input, { justifyContent: 'center', opacity: field === 'po_end' && !f.po_start ? 0.5 : 1 }]}
                  >
                    <Text style={{ color: f[field] ? '#000' : '#999', fontSize: 8 * s }}>{displayDate(f[field])}</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
          <Text style={{ fontSize: 5 * s, fontWeight: '200', marginTop: 6 * s }}>PO dibuka pada tanggal buka dan berakhir pada tanggal tutup.</Text>
        </>
      )}
      {f.status === 'coming_soon' && (
        <>
          <Text style={label}>Tanggal rilis</Text>
          {Platform.OS === 'web' ? (
            <TextInput
              value={f.po_start}
              onChangeText={set('po_start')}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#999"
              style={input}
            />
          ) : (
            <Pressable onPress={() => openDatePicker('po_start')} style={[input, { justifyContent: 'center' }]}>
              <Text style={{ color: f.po_start ? '#000' : '#999', fontSize: 8 * s }}>{displayDate(f.po_start)}</Text>
            </Pressable>
          )}
          <Text style={{ fontSize: 5 * s, fontWeight: '200', marginTop: 6 * s }}>Produk otomatis menjadi Ready Stock pada tanggal ini.</Text>
        </>
      )}
      {['available', 'restock', 'sold_out'].includes(f.status) && (
        <Text style={{ fontSize: 5 * s, fontWeight: '200', marginTop: 6 * s }}>
          {f.status === 'available' && 'Produk tetap tersedia sampai status diubah atau produk dihapus.'}
          {f.status === 'restock' && 'Peminat yang wishlist produk ini akan diberi notifikasi. Ubah status ke Sold Out saat stok habis.'}
          {f.status === 'sold_out' && 'Produk tidak tersedia sampai stok kembali dan status diubah.'}
        </Text>
      )}
      {Platform.OS === 'ios' && activeDate && f.status === 'pre_order' && (
        <View style={{ alignItems: 'flex-end' }}>
          <DateTimePicker
            value={toDate(f[activeDate])}
            mode="date"
            display="inline"
            minimumDate={activeDate === 'po_end' ? toDate(f.po_start) : toDate()}
            onChange={(_, selectedDate) => {
              if (selectedDate) selectScheduleDate(activeDate, selectedDate)
            }}
          />
          <Pressable onPress={() => setActiveDate(null)} style={{ padding: 8 * s }}>
            <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>Selesai</Text>
          </Pressable>
        </View>
      )}
      {Platform.OS === 'ios' && activeDate && f.status === 'coming_soon' && (
        <View style={{ alignItems: 'flex-end' }}>
          <DateTimePicker
            value={toDate(f.po_start)}
            mode="date"
            display="inline"
            minimumDate={nextDate()}
            onChange={(_, selectedDate) => {
              if (selectedDate) selectScheduleDate('po_start', selectedDate)
            }}
          />
          <Pressable onPress={() => setActiveDate(null)} style={{ padding: 8 * s }}>
            <Text style={{ color: ORANGE, fontSize: 8 * s, fontWeight: '600' }}>Selesai</Text>
          </Pressable>
        </View>
      )}
      <Pressable onPress={save} disabled={saving} style={{ backgroundColor: ORANGE, opacity: saving ? 0.7 : 1, borderRadius: 10 * s, height: 28 * s, alignItems: 'center', justifyContent: 'center', marginTop: 16 * s }}>
        <Text style={{ color: '#fff', fontSize: 10 * s, fontWeight: '600' }}>{saving ? 'Menyimpan...' : 'Publikasikan'}</Text>
      </Pressable>
    </Screen>
  )
}
