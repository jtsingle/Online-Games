export async function checkHealth(origin: string, probe: () => Promise<void>) {
  const result = await fetch(`${origin}/v1/health`, {
    signal: AbortSignal.timeout(8000), redirect: 'error', cache: 'no-store',
  })
  if (!result.ok || (await result.json()).status !== 'ok') throw new Error('API check failed')
  await probe()
}
