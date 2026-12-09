import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import StatusPill from './StatusPill'
import { imgSource, rupiah, shadow, useScale } from '../lib/ui'

export default function ProductRow({ p }) {
  const s = useScale()
  const router = useRouter()
  const src = imgSource(p.image)
  return (
    <Pressable
      onPress={() => router.push(`/product/${p.product_id}`)}
      style={[styles.card, { borderRadius: 6 * s, padding: 8 * s, marginBottom: 14 * s }]}
    >
      <View style={{ width: 41 * s, height: 41 * s, borderRadius: 10 * s, backgroundColor: '#FDE6D8', overflow: 'hidden' }}>
        {src && <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />}
      </View>
      <View style={{ flex: 1, marginLeft: 8 * s }}>
        <Text numberOfLines={1} style={{ fontSize: 8 * s, fontWeight: '600', color: '#201B18' }}>{p.product_name}</Text>
        <Text numberOfLines={1} style={{ fontSize: 6.5 * s, color: '#756B64' }}>{p.brand_name}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 * s }}>
          <Text style={{ fontSize: 7 * s, fontWeight: '500', color: '#201B18' }}>{rupiah(p.price)}</Text>
          <StatusPill status={p.status} />
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({ card: { backgroundColor: '#F7F7F7', flexDirection: 'row', alignItems: 'center', ...shadow } })
