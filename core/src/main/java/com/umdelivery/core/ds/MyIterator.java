package com.umdelivery.core.ds;

/**
 * Iterator interface for traversing collections.
 */
public interface MyIterator<T> {
    boolean hasNext();

    T next();
}
