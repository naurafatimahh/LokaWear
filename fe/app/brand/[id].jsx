import { useEffect, useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import Screen from '../../components/Screen'
import { api } from '../../lib/api'
import { ORANGE, shadow, useScale } from '../../lib/ui'

export default function VisitBrand() {
  const s = useScale()
  const { id } = useLocalSearchParams()
  const [b, setB] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api(`/api/brands/${id}`).then((r) => setB(r.data)).catch((e) => setError(e.message))
  }, [id])

  if (!b) return <Screen title="Brand" nav={false}>{error && <Text style={{ color: '#B91C1C' }}>{error}</Text>}</Screen>
  const links = [['Instagram', b.instagram_url], ['TikTok', b.tiktok_url], ['Website', b.website_url]].filter(([, url]) => url)

  return (
    <Screen title={b.brand_name} subtitle={`Local brand${b.city ? ` - ${b.city}` : ''}`} nav={false}>
      {b.description && <Text style={{ fontSize: 8 * s, marginBottom: 10 * s }}>{b.description}</Text>}
      <Text style={{ fontSize: 10 * s, fontWeight: '600', marginBottom: 8 * s }}>Visit the brand</Text>
      {links.map(([name, url]) => (
        <Pressable
          key={name}
          onPress={() => Linking.openURL(url)}
          style={[{ backgroundColor: '#fff', borderRadius: 10 * s, padding: 10 * s, marginBottom: 12 * s, flexDirection: 'row', justifyContent: 'space-between' }, shadow]}
        >
          <View>
            <Text style={{ fontSize: 8 * s, fontWeight: '600' }}>{name}</Text>
            <Text numberOfLines={1} style={{ fontSize: 5 * s }}>{url}</Text>
          </View>
          <Text style={{ fontSize: 10 * s, fontWeight: '600', color: ORANGE }}>Open</Text>
        </Pressable>
      ))}
      {links.length === 0 && <Text style={{ fontSize: 8 * s, color: '#6E6157' }}>Brand belum mencantumkan link.</Text>}
    </Screen>
  )
}
