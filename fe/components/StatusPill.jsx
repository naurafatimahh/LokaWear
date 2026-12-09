import { Text, View } from 'react-native'
import { STATUS, useScale } from '../lib/ui'

export default function StatusPill({ status }) {
  const s = useScale()
  const st = STATUS[status] ?? STATUS.available
  return (
    <View style={{ backgroundColor: st.bg, borderRadius: 7 * s, paddingHorizontal: 7 * s, paddingVertical: 2 * s }}>
      <Text style={{ color: st.fg, fontSize: 7 * s, fontWeight: '500' }}>{st.label}</Text>
    </View>
  )
}
