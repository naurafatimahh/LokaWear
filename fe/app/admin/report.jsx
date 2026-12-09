import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import Screen, { ADMIN_TABS } from '../../components/Screen'
import { api } from '../../lib/api'
import { ORANGE, shadow, useScale } from '../../lib/ui'
import { useSession } from '../../lib/useSession'

const PERIODS = [
  { label: '7 Hari', days: 7 },
  { label: '30 Hari', days: 30 },
  { label: '6 Bulan', days: 180 },
]
const emptyRecords = { users: [], brands: [], products: [] }

const dateValue = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[char]))

export default function AdminReport() {
  const s = useScale()
  const session = useSession()
  const [records, setRecords] = useState(emptyRecords)
  const [period, setPeriod] = useState(180)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const load = useCallback(async () => {
    if (!session) return
    setLoading(true)
    setError(null)
    try {
      const [users, brands, products] = await Promise.all([
        api('/api/users', { token: session.token }),
        api('/api/brands'),
        api('/api/products'),
      ])
      setRecords({ users, brands: brands.data, products: products.data })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    load()
  }, [load])

  const report = useMemo(() => {
    const now = new Date()
    const start = new Date(now)
    start.setDate(start.getDate() - period + 1)
    start.setHours(0, 0, 0, 0)
    const isInRange = (value) => {
      const date = dateValue(value)
      return date && date >= start && date <= now
    }
    const countBy = (list, key = 'created_at') => list.filter((item) => isInRange(item[key])).length
    const counts = {
      User: countBy(records.users),
      Brand: countBy(records.brands),
      Produk: countBy(records.products),
      PO: records.products.filter((p) => p.status === 'pre_order' && isInRange(p.po_start || p.created_at)).length,
    }

    let buckets
    if (period === 180) {
      const firstMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1)
      buckets = Array.from({ length: 6 }, (_, index) => {
        const from = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index, 1)
        const to = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index + 1, 1)
        const itemCount = [...records.users, ...records.brands, ...records.products]
          .filter((item) => {
            const date = dateValue(item.created_at)
            return date && date >= from && date < to
          }).length
        return { label: from.toLocaleDateString('id-ID', { month: 'short' }), value: itemCount }
      })
    } else {
      const size = period === 7 ? 1 : 6
      const amount = period === 7 ? 7 : 5
      buckets = Array.from({ length: amount }, (_, index) => {
        const from = new Date(start)
        from.setDate(from.getDate() + index * size)
        const to = new Date(from)
        to.setDate(to.getDate() + size)
        const itemCount = [...records.users, ...records.brands, ...records.products]
          .filter((item) => {
            const date = dateValue(item.created_at)
            return date && date >= from && date < to
          }).length
        return {
          label: period === 7 ? from.toLocaleDateString('id-ID', { day: 'numeric' }) : `M${index + 1}`,
          value: itemCount,
        }
      })
    }
    return { counts, buckets }
  }, [period, records])

  const downloadReport = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const available = await Sharing.isAvailableAsync()
      if (!available) throw new Error('Fitur berbagi file tidak tersedia pada perangkat ini.')

      const rows = Object.entries(report.counts)
        .map(([label, count]) => `<tr><td>${escapeHtml(label)}</td><td>${count}</td></tr>`)
        .join('')
      const html = `
        <html>
          <body style="font-family:Arial,sans-serif;color:#241810;padding:28px">
            <h1>LokaWear - Laporan Admin</h1>
            <p>Periode: ${PERIODS.find((item) => item.days === period)?.label}</p>
            <table style="width:100%;border-collapse:collapse">
              <thead><tr><th style="text-align:left;border-bottom:1px solid #ccc;padding:8px">Kategori</th><th style="text-align:left;border-bottom:1px solid #ccc;padding:8px">Jumlah</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
            <p style="color:#756B64;margin-top:24px">Laporan dibuat ${escapeHtml(new Date().toLocaleString('id-ID'))}</p>
          </body>
        </html>`
      const file = await Print.printToFileAsync({ html })
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Unduh ringkasan laporan',
        UTI: 'com.adobe.pdf',
      })
    } catch (e) {
      Alert.alert('Gagal membuat laporan', e.message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Screen title="Laporan" eyebrow="LokaWear" back={false} tabs={ADMIN_TABS}>
      <View style={{ flexDirection: 'row', gap: 5 * s, marginBottom: 9 * s }}>
        {PERIODS.map((item) => (
          <Pressable
            key={item.days}
            onPress={() => setPeriod(item.days)}
            style={{ borderRadius: 8 * s, paddingHorizontal: 8 * s, paddingVertical: 4 * s, backgroundColor: period === item.days ? ORANGE : '#FDE6D8' }}
          >
            <Text style={{ color: period === item.days ? '#fff' : ORANGE, fontSize: 6 * s, fontWeight: '600' }}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {error && (
        <View style={{ marginBottom: 8 * s }}>
          <Text style={{ fontSize: 8 * s, color: '#B91C1C' }}>{error}</Text>
          <Pressable onPress={load}><Text style={{ color: ORANGE, fontSize: 8 * s, marginTop: 4 * s }}>Coba lagi</Text></Pressable>
        </View>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 * s }}>
        {Object.entries(report.counts).map(([label, count]) => (
          <View key={label} style={[{ width: '48%', backgroundColor: '#F7F7F7', borderWidth: 1, borderColor: 'rgba(194,65,12,0.2)', borderRadius: 5 * s, padding: 8 * s }, shadow]}>
            <Text style={{ fontSize: 7 * s }}>Laporan {label}</Text>
            <Text style={{ fontSize: 12 * s, fontWeight: '700', color: ORANGE, marginTop: 6 * s }}>
              {loading ? '...' : `${count} data`}
            </Text>
          </View>
        ))}
      </View>

      <View style={[{ marginTop: 13 * s, backgroundColor: '#F7F7F7', borderWidth: 1, borderColor: 'rgba(194,65,12,0.2)', borderRadius: 5 * s, padding: 8 * s }, shadow]}>
        <Text style={{ fontSize: 7 * s, marginBottom: 8 * s }}>Analisis aktivitas</Text>
        <View style={{ height: 45 * s, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 5 * s }}>
          {report.buckets.map((bucket, index) => {
            const max = Math.max(1, ...report.buckets.map((item) => item.value))
            const height = Math.max(5 * s, (bucket.value / max) * 38 * s)
            return (
              <View key={`${bucket.label}-${index}`} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
                <View style={{ width: '100%', height, borderRadius: 4 * s, backgroundColor: index === report.buckets.length - 1 ? ORANGE : '#FDE6D8' }} />
                <Text style={{ fontSize: 5 * s, color: '#756B64', marginTop: 3 * s }}>{bucket.label}</Text>
              </View>
            )
          })}
        </View>
      </View>

      <Pressable
        onPress={downloadReport}
        disabled={exporting || loading || !!error}
        style={{ height: 145 * s, borderRadius: 6 * s, backgroundColor: ORANGE, marginTop: 16 * s, alignItems: 'center', justifyContent: 'center', ...shadow, opacity: exporting || loading || !!error ? 0.65 : 1 }}
      >
        {exporting ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 9 * s, fontWeight: '700' }}>Unduh Ringkasan (PDF)</Text>}
      </Pressable>
    </Screen>
  )
}
