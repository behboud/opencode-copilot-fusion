/** Tiny insertion-ordered LRU map (no dependencies). */
export class LruMap extends Map {
    maxSize;
    constructor(maxSize = 256) {
        super();
        this.maxSize = maxSize;
    }
    get(key) {
        const value = super.get(key);
        if (value !== undefined) {
            // Re-insert at the tail so eviction is by recency, not insertion.
            this.delete(key);
            super.set(key, value);
        }
        return value;
    }
    set(key, value) {
        if (this.has(key))
            this.delete(key);
        super.set(key, value);
        while (this.size > this.maxSize) {
            const oldest = this.keys().next().value;
            if (oldest === undefined)
                break;
            this.delete(oldest);
        }
        return this;
    }
}
