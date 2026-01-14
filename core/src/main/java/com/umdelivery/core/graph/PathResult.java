package com.umdelivery.core.graph;

import com.umdelivery.core.ds.MyLinkedList;

/**
 * Result of a shortest path calculation.
 * Contains the path (sequence of locations) and total distance.
 * 
 * Uses custom MyLinkedList for strict project requirements.
 */
public class PathResult {
    private final MyLinkedList<String> path; // Sequence of location names
    private final int totalDistance; // Sum of edge weights

    public PathResult(MyLinkedList<String> path, int totalDistance) {
        this.path = path;
        this.totalDistance = totalDistance;
    }

    public MyLinkedList<String> getPath() {
        return path;
    }

    public int getTotalDistance() {
        return totalDistance;
    }

    /**
     * Check if a valid path was found.
     */
    public boolean isReachable() {
        return totalDistance != -1 && path != null && !path.isEmpty();
    }

    @Override
    public String toString() {
        if (!isReachable()) {
            return "No path found";
        }
        StringBuilder sb = new StringBuilder();
        for (String loc : path) {
            if (sb.length() > 0)
                sb.append(" -> ");
            sb.append(loc);
        }
        sb.append(" (Distance: ").append(totalDistance).append(")");
        return sb.toString();
    }
}
