package com.umdelivery.core.graph;

import com.umdelivery.core.ds.MinHeap;
import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyIterator;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.model.Edge;

/**
 * Dijkstra's Shortest Path Algorithm implementation.
 * 
 * REWRITTEN to use ONLY custom data structures (MinHeap, MyHashMap,
 * MyLinkedList).
 * No standard library collections used for core logic.
 * 
 * Time Complexity: O(E log V) using Min Heap + Adjacency List
 */
public class DijkstraShortestPath {

    // Helper node for Priority Queue (Min Heap)
    private static class DijkstraNode implements Comparable<DijkstraNode> {
        String location;
        int distance;

        public DijkstraNode(String location, int distance) {
            this.location = location;
            this.distance = distance;
        }

        @Override
        public int compareTo(DijkstraNode other) {
            return Integer.compare(this.distance, other.distance);
        }
    }

    /**
     * Find the shortest path between two locations.
     */
    public PathResult findShortestPath(CampusGraph graph, String source, String destination) {
        // Step 0: Validate input
        if (!graph.hasLocation(source)) {
            System.out.println("Error: Source location '" + source + "' not found in graph.");
            return new PathResult(new MyLinkedList<>(), -1);
        }
        if (!graph.hasLocation(destination)) {
            System.out.println("Error: Destination location '" + destination + "' not found in graph.");
            return new PathResult(new MyLinkedList<>(), -1);
        }

        // Step 1: Initialize data structures

        // distance[v] = shortest known distance from source to v
        // We initialize implicitly: if not in map, distance is INFINITY
        MyHashMap<String, Integer> distanceMap = new MyHashMap<>();

        // previous[v] = the vertex before v on the shortest path
        MyHashMap<String, String> previousMap = new MyHashMap<>();

        // visited set implemented as HashMap<String, Boolean>
        MyHashMap<String, Boolean> visited = new MyHashMap<>();

        // Custom Min Heap
        // Capacity: roughly number of edges, but let's start with num locations * 2
        // safeguard
        MinHeap<DijkstraNode> pq = new MinHeap<>(graph.getLocationCount() * 4 + 10);

        // Initialize source
        distanceMap.put(source, 0);
        pq.insert(new DijkstraNode(source, 0));

        // Step 2: Main Dijkstra loop
        while (!pq.isEmpty()) {
            DijkstraNode current = pq.extractMin();
            String u = current.location;
            int distU = current.distance;

            // Skip if already finalized (visited)
            if (visited.containsKey(u)) {
                continue;
            }
            visited.put(u, true);

            // Early termination
            if (u.equals(destination)) {
                break;
            }

            // Optimization: if we popped a node with distance > known distance, skip
            Integer knownDist = distanceMap.get(u);
            if (knownDist != null && distU > knownDist) {
                continue;
            }

            // Step 3: Relax edges
            MyLinkedList<Edge> neighbors = graph.getNeighbors(u);
            MyIterator<Edge> edgeIter = neighbors.iterator();
            while (edgeIter.hasNext()) {
                Edge edge = edgeIter.next();
                String v = edge.getDestination();
                int weight = edge.getDistance();

                if (visited.containsKey(v)) {
                    continue;
                }

                int newDist = distU + weight;
                Integer currentDistV = distanceMap.get(v);

                // If new path is shorter (or no path known yet)
                if (currentDistV == null || newDist < currentDistV) {
                    distanceMap.put(v, newDist);
                    previousMap.put(v, u);
                    pq.insert(new DijkstraNode(v, newDist));
                }
            }
        }

        // Step 5: Reconstruct path
        return reconstructPath(source, destination, distanceMap, previousMap);
    }

    private PathResult reconstructPath(String source, String destination,
            MyHashMap<String, Integer> distance,
            MyHashMap<String, String> previous) {

        Integer finalDist = distance.get(destination);
        if (finalDist == null) {
            return new PathResult(new MyLinkedList<>(), -1);
        }

        // Build path backwards: Destination -> ... -> Source
        MyLinkedList<String> path = new MyLinkedList<>();
        String current = destination;

        // We'll store it in a temporary list to reverse it effectively
        // Actually MyLinkedList has addFirst! O(1)!
        // So we can build the path correctly from Source to Destination by adding
        // first?
        // No, we are traversing Dest -> Source.
        // Dest -> addFirst -> [Dest]
        // Prev -> addFirst -> [Prev, Dest]
        // Source -> addFirst -> [Source, ..., Dest]
        // Perfect! No need to reverse manually.

        while (current != null) {
            path.addFirst(current);
            if (current.equals(source))
                break; // Safety break
            current = previous.get(current);
        }

        // Verify start
        if (path.isEmpty() || !path.get(0).equals(source)) {
            // Path incomplete (should not happen if distance wasn't null, but good safety)
            return new PathResult(new MyLinkedList<>(), -1);
        }

        return new PathResult(path, finalDist);
    }

    /**
     * Compute shortest path through multiple waypoints.
     */
    public PathResult findPathThroughWaypoints(CampusGraph graph, MyLinkedList<String> waypoints) {
        if (waypoints.size() < 2) {
            return new PathResult(new MyLinkedList<>(), -1);
        }

        MyLinkedList<String> fullPath = new MyLinkedList<>();
        int totalDistance = 0;

        // Iterate manually through waypoints
        // waypoints: [A, B, C] -> Path(A,B) + Path(B,C)

        for (int i = 0; i < waypoints.size() - 1; i++) {
            String start = waypoints.get(i);
            String end = waypoints.get(i + 1);

            PathResult segment = findShortestPath(graph, start, end);

            if (!segment.isReachable()) {
                return new PathResult(new MyLinkedList<>(), -1);
            }

            MyLinkedList<String> segmentPath = segment.getPath();

            // Add segment to full path
            if (fullPath.isEmpty()) {
                // First segment: add all
                MyIterator<String> pathIter = segmentPath.iterator();
                while (pathIter.hasNext()) {
                    fullPath.addLast(pathIter.next());
                }
            } else {
                // Subsequent segments: skip first element (duplicate of previous segment's end)
                // segmentPath: [B, ..., C]
                boolean first = true;
                MyIterator<String> pathIter = segmentPath.iterator();
                while (pathIter.hasNext()) {
                    String loc = pathIter.next();
                    if (first) {
                        first = false;
                        continue;
                    }
                    fullPath.addLast(loc);
                }
            }
            totalDistance += segment.getTotalDistance();
        }

        return new PathResult(fullPath, totalDistance);
    }
}
