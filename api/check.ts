import { handleSchedule } from '@vercel/schedules'
import { production } from '../backend/firebase.ts'
import { checkHealth } from '../backend/health.ts'

const backend = production([])

export const POST = handleSchedule(async ({ executionId }) => {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (!host || !/^[a-z0-9-]+\.vercel\.app$/.test(host)) throw new Error('Invalid production hostname')
  const start = Date.now()
  try {
    await checkHealth(`https://${host}`, backend.probe)
    console.info(JSON.stringify({ executionId, status: 'healthy', ms: Date.now() - start }))
  } catch {
    console.error(JSON.stringify({ executionId, status: 'unhealthy', ms: Date.now() - start }))
    throw new Error('Arcade API or Firestore health check failed')
  }
})
