import { useEffect, useState } from 'react'
import { getSession } from './auth'

// null selama sesi belum terbaca
export function useSession() {
  const [session, setSession] = useState(null)
  useEffect(() => {
    getSession().then(setSession)
  }, [])
  return session
}
