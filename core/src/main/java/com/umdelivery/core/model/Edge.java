package com.umdelivery.core.model;

/**
 * Represents an edge in the campus graph.
 * Each edge connects to a destination location with a specific distance.
 */
public class Edge {
    private final String destination;
    private final int distance;

    public Edge(String destination, int distance) {
        this.destination = destination;
        this.distance = distance;
    }

    public String getDestination() {
        return destination;
    }

    public int getDistance() {
        return distance;
    }

    @Override
    public String toString() {
        return destination + "(" + distance + ")";
    }
}
