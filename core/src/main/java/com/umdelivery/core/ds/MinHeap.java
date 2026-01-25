package com.umdelivery.core.ds;

/**
 * Custom Min Heap implementation.
 * Used for Dijkstra's algorithm to efficiently retrieve the minimum weight
 * node.
 * 
 * Time Complexity:
 * - insert: O(log n)
 * - extractMin: O(log n)
 * - isEmpty: O(1)
 */
public class MinHeap<T extends Comparable<T>> {
    private T[] heap;
    private int size;
    private int capacity;

    @SuppressWarnings("unchecked")
    public MinHeap(int capacity) {
        this.capacity = capacity;
        this.size = 0;
        this.heap = (T[]) new Comparable[capacity];
    }

    private int parent(int i) {
        return (i - 1) / 2;
    }

    private int left(int i) {
        return 2 * i + 1;
    }

    private int right(int i) {
        return 2 * i + 2;
    }

    /**
     * Insert a new key into the heap.
     */
    public void insert(T key) {
        if (size == capacity) {
            // Simple resize strategy for student project
            resize();
        }

        // First insert the new key at the end
        size++;
        int i = size - 1;
        heap[i] = key;

        // Fix the min heap property if it is violated
        while (i != 0 && heap[parent(i)].compareTo(heap[i]) > 0) {
            swap(i, parent(i));
            i = parent(i);
        }
    }

    /**
     * Extract the minimum element (root).
     */
    public T extractMin() {
        if (size <= 0)
            return null;
        if (size == 1) {
            size--;
            return heap[0];
        }

        // Store the minimum value, and remove it from heap
        T root = heap[0];
        heap[0] = heap[size - 1];
        size--;
        minHeapify(0);

        return root;
    }

    /**
     * A recursive method to heapify a subtree with the root at given index.
     */
    private void minHeapify(int i) {
        int l = left(i);
        int r = right(i);
        int smallest = i;

        if (l < size && heap[l].compareTo(heap[i]) < 0)
            smallest = l;
        if (r < size && heap[r].compareTo(heap[smallest]) < 0)
            smallest = r;

        if (smallest != i) {
            swap(i, smallest);
            minHeapify(smallest);
        }
    }

    private void swap(int i, int j) {
        T temp = heap[i];
        heap[i] = heap[j];
        heap[j] = temp;
    }

    @SuppressWarnings("unchecked")
    private void resize() {
        capacity *= 2;
        T[] newHeap = (T[]) new Comparable[capacity];
        System.arraycopy(heap, 0, newHeap, 0, size);
        heap = newHeap;
    }

    public boolean isEmpty() {
        return size == 0;
    }

    // Peek at minimum element without removing
    public T peek() {
        if (size <= 0) {
            return null;
        }
        return heap[0];
    }

    public int size() {
        return size;
    }
}
