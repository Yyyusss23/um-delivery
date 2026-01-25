package com.umdelivery.core.ds;

/**
 * Custom HashMap implementation using separate chaining (array of linked
 * lists).
 * 
 * Time Complexity:
 * - put: O(1) average
 * - get: O(1) average
 * - containsKey: O(1) average
 */
public class MyHashMap<K, V> {
    private static final int DEFAULT_CAPACITY = 256;

    // Entry class for the linked list nodes in buckets
    public static class Entry<K, V> {
        K key;
        V value;
        Entry<K, V> next;

        public Entry(K key, V value) {
            this.key = key;
            this.value = value;
        }

        public K getKey() {
            return key;
        }

        public V getValue() {
            return value;
        }
    }

    private Entry<K, V>[] buckets;
    private int size;
    private int capacity;

    @SuppressWarnings("unchecked")
    public MyHashMap() {
        this.capacity = DEFAULT_CAPACITY;
        this.buckets = new Entry[capacity];
        this.size = 0;
    }

    // Safe key comparison (handles null keys)
    private boolean keysEqual(K a, K b) {
        if (a == b)
            return true;
        if (a == null || b == null)
            return false;
        return a.equals(b);
    }

    // Safe bucket index (handles Integer.MIN_VALUE)
    private int getBucketIndex(K key) {
        if (key == null)
            return 0;
        int h = key.hashCode();
        h = h & 0x7fffffff; // clear sign bit
        return h % capacity;
    }

    public void put(K key, V value) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];

        // Check if key exists
        while (head != null) {
            if (keysEqual(head.key, key)) {
                head.value = value;
                return;
            }
            head = head.next;
        }

        // Insert new entry at head of chain
        size++;
        head = buckets[index];
        Entry<K, V> newEntry = new Entry<>(key, value);
        newEntry.next = head;
        buckets[index] = newEntry;
    }

    public V get(K key) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];

        while (head != null) {
            if (keysEqual(head.key, key)) {
                return head.value;
            }
            head = head.next;
        }
        return null;
    }

    public V getOrDefault(K key, V defaultValue) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];

        while (head != null) {
            if (keysEqual(head.key, key)) {
                return head.value;
            }
            head = head.next;
        }
        return defaultValue;
    }

    // Proper containsKey (works even if value is null)
    public boolean containsKey(K key) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];

        while (head != null) {
            if (keysEqual(head.key, key)) {
                return true;
            }
            head = head.next;
        }
        return false;
    }

    public MyLinkedList<K> keys() {
        MyLinkedList<K> result = new MyLinkedList<>();
        for (int i = 0; i < capacity; i++) {
            Entry<K, V> head = buckets[i];
            while (head != null) {
                result.addLast(head.key);
                head = head.next;
            }
        }
        return result;
    }

    public MyLinkedList<Entry<K, V>> entries() {
        MyLinkedList<Entry<K, V>> result = new MyLinkedList<>();
        for (int i = 0; i < capacity; i++) {
            Entry<K, V> head = buckets[i];
            while (head != null) {
                result.addLast(head);
                head = head.next;
            }
        }
        return result;
    }

    public MyLinkedList<V> values() {
        MyLinkedList<V> result = new MyLinkedList<>();
        for (int i = 0; i < capacity; i++) {
            Entry<K, V> head = buckets[i];
            while (head != null) {
                result.addLast(head.value);
                head = head.next;
            }
        }
        return result;
    }

    // Remove entry by key
    public V remove(K key) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];
        Entry<K, V> prev = null;

        while (head != null) {
            if (keysEqual(head.key, key)) {
                if (prev != null) {
                    prev.next = head.next;
                } else {
                    buckets[index] = head.next;
                }
                size--;
                return head.value;
            }
            prev = head;
            head = head.next;
        }
        return null;
    }

    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return size == 0;
    }
}
