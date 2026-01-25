package com.umdelivery.core.graph;

import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyIterator;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.model.Edge;

/**
 * Campus graph representation using adjacency list.
 * 
 * Data Structure: MyHashMap<String, MyLinkedList<Edge>>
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
    private final MyHashMap<String, MyLinkedList<Edge>> adjacencyList;

    public CampusGraph() {
        this.adjacencyList = new MyHashMap<>();
    }

    /**
     * Add a new location (vertex) to the graph.
     * Time: O(1) average
     */
    public void addLocation(String name) {
        if (!adjacencyList.containsKey(name)) {
            adjacencyList.put(name, new MyLinkedList<>());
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
        adjacencyList.get(from).addLast(new Edge(to, distance));
        adjacencyList.get(to).addLast(new Edge(from, distance));
    }

    /**
     * Get all neighbors (adjacent locations) of a given location.
     * Time: O(1) average
     */
    public MyLinkedList<Edge> getNeighbors(String location) {
        MyLinkedList<Edge> neighbors = adjacencyList.get(location);
        return neighbors != null ? neighbors : new MyLinkedList<>();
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
     * Time: O(n) - traversing buckets
     */
    public MyLinkedList<String> getAllLocations() {
        return adjacencyList.keys();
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

        // Iterate through custom hash map entries
        MyIterator<MyHashMap.Entry<String, MyLinkedList<Edge>>> entryIter = adjacencyList.entries().iterator();
        while (entryIter.hasNext()) {
            MyHashMap.Entry<String, MyLinkedList<Edge>> entry = entryIter.next();
            String location = entry.getKey();
            MyLinkedList<Edge> edges = entry.getValue();

            System.out.print(location + " -> ");
            if (edges == null || edges.isEmpty()) {
                System.out.println("(no routes)");
            } else {
                StringBuilder sb = new StringBuilder();
                MyIterator<Edge> edgeIter = edges.iterator();
                boolean first = true;
                while (edgeIter.hasNext()) {
                    if (!first)
                        sb.append(", ");
                    sb.append(edgeIter.next().toString());
                    first = false;
                }
                System.out.println(sb.toString());
            }
        }
        System.out.println();
    }
}
