/** Tiny insertion-ordered LRU map (no dependencies). */
export declare class LruMap<K, V> extends Map<K, V> {
    private readonly maxSize;
    constructor(maxSize?: number);
    get(key: K): V | undefined;
    set(key: K, value: V): this;
}
