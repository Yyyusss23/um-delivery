package com.umdelivery.core.graph;

import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyIterator;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.ds.MyQueue;
import com.umdelivery.core.model.Edge;

/**
 * BFS-based shortest path (fewest hops) implementation.
 * Returns path with minimum number of edges.
 */
public class BFSShortestPath {

    /**
     * Find path with fewest hops between two locations.
     */
    public PathResult findShortestPath(CampusGraph graph, String source, String destination) {
        if (!graph.hasLocation(source)) {
            return PathResult.notFound();
        }
        if (!graph.hasLocation(destination)) {
            return PathResult.notFound();
        }

        if (source.equals(destination)) {
            MyLinkedList<String> path = new MyLinkedList<>();
            path.addLast(source);
            return new PathResult(path, 0);
        }

        // BFS queue
        MyQueue<String> queue = new MyQueue<>();

        // Track visited nodes
        MyHashMap<String, Boolean> visited = new MyHashMap<>();

        // Track previous node for path reconstruction
        MyHashMap<String, String> previous = new MyHashMap<>();

        queue.enqueue(source);
        visited.put(source, true);

        while (!queue.isEmpty()) {
            String current = queue.dequeue();

            if (current.equals(destination)) {
                return reconstructPath(graph, source, destination, previous);
            }

            MyLinkedList<Edge> neighbors = graph.getNeighbors(current);
            MyIterator<Edge> iter = neighbors.iterator();
            while (iter.hasNext()) {
                Edge edge = iter.next();
                String neighbor = edge.getDestination();
                if (!visited.containsKey(neighbor)) {
                    visited.put(neighbor, true);
                    previous.put(neighbor, current);
                    queue.enqueue(neighbor);
                }
            }
        }

        return PathResult.notFound();
    }

    private PathResult reconstructPath(CampusGraph graph, String source, String destination,
            MyHashMap<String, String> previous) {

        MyLinkedList<String> path = new MyLinkedList<>();
        String current = destination;
        int totalDistance = 0;

        // Build path backwards
        while (current != null) {
            path.addFirst(current);
            String prev = previous.get(current);
            if (prev != null) {
                // Sum actual edge weights for total distance
                int weight = getEdgeWeight(graph, prev, current);
                if (weight < 0) {
                    // Edge not found - graph inconsistency
                    return PathResult.notFound();
                }
                totalDistance += weight;
            }
            if (current.equals(source))
                break;
            current = prev;
        }

        // Verify path starts at source
        if (path.isEmpty() || !path.get(0).equals(source)) {
            return PathResult.notFound();
        }

        return new PathResult(path, totalDistance);
    }

    private int getEdgeWeight(CampusGraph graph, String from, String to) {
        MyLinkedList<Edge> edges = graph.getNeighbors(from);
        MyIterator<Edge> iter = edges.iterator();
        while (iter.hasNext()) {
            Edge edge = iter.next();
            if (edge.getDestination().equals(to)) {
                return edge.getDistance();
            }
        }
        return -1; // Not found
    }
}
