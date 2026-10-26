/** Map plafonnée (LRU) : remplace n'importe quel `new Map()` servant de cache. */
export class LruMap<K, V> extends Map<K, V> {
  constructor(
    private readonly max: number,
    private readonly onEvict?: (key: K, value: V) => void,
  ) {
    super()
  }

  override get(key: K): V | undefined {
    if (!super.has(key)) return undefined
    const v = super.get(key) as V
    super.delete(key)
    super.set(key, v) // remet en fin = « récemment utilisé »
    return v
  }

  override set(key: K, value: V): this {
    if (super.has(key)) super.delete(key)
    super.set(key, value)
    while (this.size > this.max) {
      const oldest = this.keys().next().value as K
      const v = super.get(oldest) as V
      super.delete(oldest)
      this.onEvict?.(oldest, v)
    }
    return this
  }
}