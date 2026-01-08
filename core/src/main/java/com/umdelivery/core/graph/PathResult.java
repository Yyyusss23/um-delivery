package com.umdelivery.core.graph;

import java.util.List;

/**
 * Result of a shortest path calculation.
 * Contains the path (sequence of locations) and total distance.
 */
public class PathResult {
    private final List<String> path; // Sequence of location names
    private final int totalDistance; // Sum of edge weights

    public PathResult(List<String> path, int totalDistance) {
        this.path = path;
        this.totalDistance = totalDistance;
    }

    public List<String> getPath() {
        return path;
    }

    public int getTotalDistance() {
        return totalDistance;
    }

    /**
     * Check if a valid path was found.
     */
    public boolean isReachable() {
        return path != null && !path.isEmpty();
    }

    @Override
    public String toString() {
        if (!isReachable()) {
            return "No path found";
        }
        return String.join(" -> ", path) + " (Distance: " + totalDistance + ")";
    }
}
