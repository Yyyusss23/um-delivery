package com.umdelivery.core.graph;

import com.umdelivery.core.model.Edge;
import java.util.*;

/**
 * Campus graph representation using adjacency list.
 * 
 * Data Structure: HashMap<String, List<Edge>>
 * - Key: Location name (vertex)
 * - Value: List of edges from this location
 * 
 * Time Complexity:
 * - addLocation: O(1) average case
 * - addRoute: O(1) average case (adds both directions for undirected graph)
 * - getNeighbors: O(1) average case
 * - hasLocation: O(1) average case
 */
public class CampusGraph {
    // Adjacency list: each location maps to a list of outgoing edges
    private final HashMap<String, List<Edge>> adjacencyList;

    public CampusGraph() {
        this.adjacencyList = new HashMap<>();
    }

    /**
     * Add a new location (vertex) to the graph.
     * Time: O(1) average
     */
    public void addLocation(String name) {
        if (!adjacencyList.containsKey(name)) {
            adjacencyList.put(name, new ArrayList<>());
        }
    }

    /**
     * Add a route (edge) between two locations.
     * Routes are UNDIRECTED: adds edges in both directions.
     * Time: O(1) average
     * 
     * @param from     Starting location
     * @param to       Destination location
     * @param distance Distance/weight of the edge
     */
    public void addRoute(String from, String to, int distance) {
        // Ensure both locations exist
        addLocation(from);
        addLocation(to);

        // Add edge in both directions (undirected graph)
        adjacencyList.get(from).add(new Edge(to, distance));
        adjacencyList.get(to).add(new Edge(from, distance));
    }

    /**
     * Get all neighbors (adjacent locations) of a given location.
     * Time: O(1) average
     */
    public List<Edge> getNeighbors(String location) {
        return adjacencyList.getOrDefault(location, Collections.emptyList());
    }

    /**
     * Check if a location exists in the graph.
     * Time: O(1) average
     */
    public boolean hasLocation(String location) {
        return adjacencyList.containsKey(location);
    }

    /**
     * Get all locations in the graph.
     * Time: O(1)
     */
    public Set<String> getAllLocations() {
        return adjacencyList.keySet();
    }

    /**
     * Get the number of locations.
     */
    public int getLocationCount() {
        return adjacencyList.size();
    }

    /**
     * Display the adjacency list (for debugging/demo).
     */
    public void displayAdjacencyList() {
        System.out.println("\n=== Campus Graph (Adjacency List) ===");
        if (adjacencyList.isEmpty()) {
            System.out.println("No locations added yet.");
            return;
        }

        for (Map.Entry<String, List<Edge>> entry : adjacencyList.entrySet()) {
            String location = entry.getKey();
            List<Edge> edges = entry.getValue();

            System.out.print(location + " -> ");
            if (edges.isEmpty()) {
                System.out.println("(no routes)");
            } else {
                StringJoiner joiner = new StringJoiner(", ");
                for (Edge edge : edges) {
                    joiner.add(edge.toString());
                }
                System.out.println(joiner.toString());
            }
        }
        System.out.println();
    }
}
