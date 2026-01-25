package com.umdelivery.core.ds;

/**
 * FIFO Queue backed by linked list.
 */
public class MyQueue<T> {
    private MyLinkedList<T> list;

    public MyQueue() {
        this.list = new MyLinkedList<>();
    }

    // Add element to back
    public void enqueue(T item) {
        list.addLast(item);
    }

    // Remove and return front element
    public T dequeue() {
        return list.removeFirst();
    }

    // View front element without removing
    public T peek() {
        return list.peekFirst();
    }

    public boolean isEmpty() {
        return list.isEmpty();
    }

    public int size() {
        return list.size();
    }

    public void clear() {
        list.clear();
    }
}
