'use client'

import { useEffect, useState } from 'react'
import { clearRejected, startQueueSync, subscribeQueue, type QueuedDurood } from '@/lib/durood/offlineQueue'

// Sends saved Durood from any page of the site, and shows what is waiting.
export default function DuroodSync() {
  const [queue, setQueue] = useState<QueuedDurood[]>([])

  useEffect(() => {
    const unsubscribe = subscribeQueue(setQueue)
    const stop = startQueueSync()
    return () => {
      unsubscribe()
      stop()
    }
  }, [])

  const sum = (list: QueuedDurood[]) => list.reduce((a, q) => a + q.duroodCount, 0).toLocaleString('en-US')
  const waiting = queue.filter((q) => !q.error)
  const refused = queue.filter((q) => q.error)
  if (!queue.length) return null

  return (
    <div className="fixed bottom-3 left-3 z-50 max-w-xs space-y-2 text-sm">
      {waiting.length > 0 && (
        <div className="bg-[#13633c] text-white px-3 py-2 shadow-lg">{sum(waiting)} Durood waiting to be sent.</div>
      )}
      {refused.length > 0 && (
        <button type="button" onClick={() => clearRejected()} className="block bg-red-800 text-white px-3 py-2 shadow-lg text-left">
          {sum(refused)} Durood could not be sent: {refused[0].error} Tap to remove.
        </button>
      )}
    </div>
  )
}
