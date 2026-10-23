// Cache mémoire partagé pour éviter de re-télécharger/reconvertir
// le même document plusieurs fois (changement d'onglet, remount, etc.)
const cache = new Map<string, string>()
const pending = new Map<string, Promise<string>>()

export async function getOrConvertDocxHtml(
  cacheKey: string,
  fetcher: () => Promise<string>,
): Promise<string> {
  if (cache.has(cacheKey)) return cache.get(cacheKey)!
  if (pending.has(cacheKey)) return pending.get(cacheKey)!

  const promise = fetcher().then((html) => {
    cache.set(cacheKey, html)
    pending.delete(cacheKey)
    return html
  }).catch((err) => {
    pending.delete(cacheKey)
    throw err
  })

  pending.set(cacheKey, promise)
  return promise
}