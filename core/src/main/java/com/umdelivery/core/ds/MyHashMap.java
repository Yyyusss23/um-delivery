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
    private static final int DEFAULT_CAPACITY = 16;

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

    private int getBucketIndex(K key) {
        if (key == null)
            return 0;
        return Math.abs(key.hashCode() % capacity);
    }

    public void put(K key, V value) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];

        // Check if key exists
        while (head != null) {
            if (head.key.equals(key)) {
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

        // Simple resize check? Keeping it simple for now as size grows
    }

    public V get(K key) {
        int index = getBucketIndex(key);
        Entry<K, V> head = buckets[index];

        while (head != null) {
            if (head.key.equals(key)) {
                return head.value;
            }
            head = head.next;
        }
        return null;
    }

    public V getOrDefault(K key, V defaultValue) {
        V value = get(key);
        return value != null ? value : defaultValue;
    }

    public boolean containsKey(K key) {
        return get(key) != null;
    }

    public MyLinkedList<K> keySet() {
        MyLinkedList<K> keys = new MyLinkedList<>();
        for (int i = 0; i < capacity; i++) {
            Entry<K, V> head = buckets[i];
            while (head != null) {
                keys.addLast(head.key);
                head = head.next;
            }
        }
        return keys;
    }

    public MyLinkedList<Entry<K, V>> entrySet() {
        MyLinkedList<Entry<K, V>> entries = new MyLinkedList<>();
        for (int i = 0; i < capacity; i++) {
            Entry<K, V> head = buckets[i];
            while (head != null) {
                entries.addLast(head);
                head = head.next;
            }
        }
        return entries;
    }

    public MyLinkedList<V> values() {
        MyLinkedList<V> values = new MyLinkedList<>();
        for (int i = 0; i < capacity; i++) {
            Entry<K, V> head = buckets[i];
            while (head != null) {
                values.addLast(head.value);
                head = head.next;
            }
        }
        return values;
    }

    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return size == 0;
    }
}
