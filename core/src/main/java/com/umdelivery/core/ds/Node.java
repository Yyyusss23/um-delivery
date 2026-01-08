package com.umdelivery.core.ds;

/**
 * Generic node for doubly-linked list.
 */
public class Node<T> {
    T data;
    Node<T> prev;
    Node<T> next;

    public Node(T data) {
        this.data = data;
        this.prev = null;
        this.next = null;
    }

    public T getData() {
        return data;
    }
}
