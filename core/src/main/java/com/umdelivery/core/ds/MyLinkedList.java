package com.umdelivery.core.ds;

import java.util.Iterator;
import java.util.NoSuchElementException;

/**
 * Custom doubly-linked list implementation.
 * Used for maintaining all orders in creation order.
 * 
 * Time Complexity:
 * - addLast: O(1) - direct access to tail
 * - addFirst: O(1) - direct access to head
 * - remove: O(n) - need to find the node first
 * - get(index): O(n) - traverse from head
 * - size: O(1) - maintained counter
 * - iterate: O(n) - traverse all nodes
 */
public class MyLinkedList<T> implements Iterable<T> {
    private Node<T> head;
    private Node<T> tail;
    private int size;

    public MyLinkedList() {
        this.head = null;
        this.tail = null;
        this.size = 0;
    }

    /**
     * Add element to the end of the list.
     * Time: O(1)
     */
    public void addLast(T data) {
        Node<T> newNode = new Node<>(data);
        if (tail == null) {
            // List is empty
            head = tail = newNode;
        } else {
            tail.next = newNode;
            newNode.prev = tail;
            tail = newNode;
        }
        size++;
    }

    /**
     * Add element to the beginning of the list.
     * Time: O(1)
     */
    public void addFirst(T data) {
        Node<T> newNode = new Node<>(data);
        if (head == null) {
            head = tail = newNode;
        } else {
            newNode.next = head;
            head.prev = newNode;
            head = newNode;
        }
        size++;
    }

    /**
     * Remove the first occurrence of the specified element.
     * Time: O(n) - need to find the element first
     */
    public boolean remove(T data) {
        Node<T> current = head;
        while (current != null) {
            if (current.data.equals(data)) {
                removeNode(current);
                return true;
            }
            current = current.next;
        }
        return false;
    }

    /**
     * Remove a specific node from the list.
     * Time: O(1) - direct node access
     */
    private void removeNode(Node<T> node) {
        if (node.prev != null) {
            node.prev.next = node.next;
        } else {
            head = node.next;
        }

        if (node.next != null) {
            node.next.prev = node.prev;
        } else {
            tail = node.prev;
        }
        size--;
    }

    /**
     * Get element at specified index.
     * Time: O(n)
     */
    public T get(int index) {
        if (index < 0 || index >= size) {
            throw new IndexOutOfBoundsException("Index: " + index + ", Size: " + size);
        }
        Node<T> current = head;
        for (int i = 0; i < index; i++) {
            current = current.next;
        }
        return current.data;
    }

    /**
     * Get the size of the list.
     * Time: O(1)
     */
    public int size() {
        return size;
    }

    /**
     * Check if list is empty.
     * Time: O(1)
     */
    public boolean isEmpty() {
        return size == 0;
    }

    /**
     * Clear all elements.
     * Time: O(1)
     */
    public void clear() {
        head = tail = null;
        size = 0;
    }

    @Override
    public Iterator<T> iterator() {
        return new Iterator<T>() {
            private Node<T> current = head;

            @Override
            public boolean hasNext() {
                return current != null;
            }

            @Override
            public T next() {
                if (!hasNext()) {
                    throw new NoSuchElementException();
                }
                T data = current.data;
                current = current.next;
                return data;
            }
        };
    }
}
