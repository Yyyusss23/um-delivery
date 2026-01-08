package com.umdelivery.core.graph;

import com.umdelivery.core.model.Edge;
import java.util.*;

/**
 * Dijkstra's Shortest Path Algorithm implementation.
 * 
 * Uses a Priority Queue for efficient selection of the next vertex to process.
 * 
 * Time Complexity: O(E log V)
 * - E = number of edges
 * - V = number of vertices (locations)
 * - Each vertex is added to PQ at most once: O(V log V) for all insertions
 * - Each edge is examined once: O(E log V) for decrease-key operations
 * 
 * Space Complexity: O(V)
 * - Distance map, previous map, and priority queue all store at most V entries
 */
public class DijkstraShortestPath {

    /**
     * Find the shortest path between two locations.
     * 
     * Algorithm steps:
     * 1. Initialize distances: source = 0, all others = infinity
     * 2. Use a priority queue to always process the vertex with smallest distance
     * 3. For each vertex, relax all its edges (update distances if shorter path
     * found)
     * 4. Track the previous vertex for path reconstruction
     * 5. Continue until destination is reached or all reachable vertices processed
     * 
     * @param graph       The campus graph
     * @param source      Starting location
     * @param destination Target location
     * @return PathResult containing the path and total distance
     */
    public PathResult findShortestPath(CampusGraph graph, String source, String destination) {
        // Step 0: Validate input
        if (!graph.hasLocation(source)) {
            System.out.println("Error: Source location '" + source + "' not found in graph.");
            return new PathResult(Collections.emptyList(), -1);
        }
        if (!graph.hasLocation(destination)) {
            System.out.println("Error: Destination location '" + destination + "' not found in graph.");
            return new PathResult(Collections.emptyList(), -1);
        }

        // Step 1: Initialize data structures
        // distance[v] = shortest known distance from source to v
        Map<String, Integer> distance = new HashMap<>();
        // previous[v] = the vertex before v on the shortest path
        Map<String, String> previous = new HashMap<>();
        // visited = set of vertices whose shortest distance is finalized
        Set<String> visited = new HashSet<>();

        // Priority queue: orders by distance (smallest first)
        // Entry format: [distance, location]
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] - b[0]);
        // Map location names to indices for PQ
        Map<String, Integer> locationIndex = new HashMap<>();
        List<String> indexToLocation = new ArrayList<>();

        int index = 0;
        for (String loc : graph.getAllLocations()) {
            locationIndex.put(loc, index);
            indexToLocation.add(loc);
            distance.put(loc, Integer.MAX_VALUE);
            index++;
        }

        // Source distance is 0
        distance.put(source, 0);
        pq.offer(new int[] { 0, locationIndex.get(source) });

        // Step 2: Main Dijkstra loop
        while (!pq.isEmpty()) {
            // Extract vertex with minimum distance
            int[] current = pq.poll();
            int currentDist = current[0];
            String currentLocation = indexToLocation.get(current[1]);

            // Skip if already processed (lazy deletion approach)
            if (visited.contains(currentLocation)) {
                continue;
            }

            // Mark as visited - shortest path to this vertex is now finalized
            visited.add(currentLocation);

            // Early termination: if we reached destination, we're done
            if (currentLocation.equals(destination)) {
                break;
            }

            // Step 3: Relax all edges from current vertex
            for (Edge edge : graph.getNeighbors(currentLocation)) {
                String neighbor = edge.getDestination();

                // Skip if already finalized
                if (visited.contains(neighbor)) {
                    continue;
                }

                // Calculate new potential distance
                int newDist = currentDist + edge.getDistance();

                // Step 4: If shorter path found, update distance and previous
                if (newDist < distance.get(neighbor)) {
                    distance.put(neighbor, newDist);
                    previous.put(neighbor, currentLocation);
                    // Add to priority queue (may create duplicates, handled by lazy deletion)
                    pq.offer(new int[] { newDist, locationIndex.get(neighbor) });
                }
            }
        }

        // Step 5: Reconstruct path from destination back to source
        return reconstructPath(source, destination, distance, previous);
    }

    /**
     * Reconstruct the shortest path from source to destination.
     * Works backwards from destination using the 'previous' map.
     */
    private PathResult reconstructPath(String source, String destination,
            Map<String, Integer> distance,
            Map<String, String> previous) {
        // Check if destination is reachable
        if (distance.get(destination) == Integer.MAX_VALUE) {
            return new PathResult(Collections.emptyList(), -1);
        }

        // Build path by backtracking from destination to source
        List<String> path = new ArrayList<>();
        String current = destination;

        while (current != null) {
            path.add(current);
            current = previous.get(current);
        }

        // Reverse to get path from source to destination
        Collections.reverse(path);

        return new PathResult(path, distance.get(destination));
    }

    /**
     * Compute shortest path through multiple waypoints.
     * Useful for: rider location -> pickup -> delivery
     * 
     * @param graph     The campus graph
     * @param waypoints List of locations to visit in order
     * @return Combined PathResult for the entire journey
     */
    public PathResult findPathThroughWaypoints(CampusGraph graph, List<String> waypoints) {
        if (waypoints.size() < 2) {
            return new PathResult(Collections.emptyList(), -1);
        }

        List<String> fullPath = new ArrayList<>();
        int totalDistance = 0;

        for (int i = 0; i < waypoints.size() - 1; i++) {
            PathResult segment = findShortestPath(graph, waypoints.get(i), waypoints.get(i + 1));

            if (!segment.isReachable()) {
                return new PathResult(Collections.emptyList(), -1);
            }

            // Add segment to full path (avoid duplicating connection points)
            if (fullPath.isEmpty()) {
                fullPath.addAll(segment.getPath());
            } else {
                // Skip first element as it's the same as last element of previous segment
                fullPath.addAll(segment.getPath().subList(1, segment.getPath().size()));
            }
            totalDistance += segment.getTotalDistance();
        }

        return new PathResult(fullPath, totalDistance);
    }
}
