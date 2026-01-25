package com.umdelivery.api.service;

import com.umdelivery.core.graph.BFSShortestPath;
import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.graph.DijkstraShortestPath;
import com.umdelivery.core.graph.PathResult;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Service for graph-based routing using custom data structures.
 * Loads campus graph from DB at startup and provides path finding.
 */
@Service
public class GraphRoutingService {
    private static final Logger log = LoggerFactory.getLogger(GraphRoutingService.class);

    private final PersistenceService persistenceService;
    private CampusGraph graph;
    private DijkstraShortestPath dijkstra;
    private BFSShortestPath bfs;

    public GraphRoutingService(PersistenceService persistenceService) {
        this.persistenceService = persistenceService;
    }

    @PostConstruct
    public void init() {
        loadGraph();
    }

    /**
     * Load or reload the campus graph from the database.
     */
    public void loadGraph() {
        log.info("Loading campus graph from database...");
        this.graph = persistenceService.buildGraphFromDb();
        this.dijkstra = new DijkstraShortestPath();
        this.bfs = new BFSShortestPath();

        int nodeCount = graph.getLocationCount();
        log.info("Campus graph loaded: {} locations", nodeCount);
    }

    /**
     * Find path using specified mode.
     * 
     * @param from Starting location code
     * @param to   Destination location code
     * @param mode "dijkstra" for shortest distance, "bfs" for fewest hops
     * @return PathResult with path and distance
     */
    public PathResult findPath(String from, String to, String mode) {
        if (graph == null) {
            log.warn("Graph not loaded, loading now...");
            loadGraph();
        }

        if ("bfs".equalsIgnoreCase(mode)) {
            return bfs.findShortestPath(graph, from, to);
        } else {
            // Default to Dijkstra (shortest distance)
            return dijkstra.findShortestPath(graph, from, to);
        }
    }

    /**
     * Find shortest distance path using Dijkstra's algorithm.
     */
    public PathResult findShortestDistancePath(String from, String to) {
        return findPath(from, to, "dijkstra");
    }

    /**
     * Find path with fewest hops using BFS.
     */
    public PathResult findFewestHopsPath(String from, String to) {
        return findPath(from, to, "bfs");
    }

    /**
     * Check if a location exists in the graph.
     */
    public boolean hasLocation(String code) {
        return graph != null && graph.hasLocation(code);
    }

    /**
     * Get the number of locations in the graph.
     */
    public int getLocationCount() {
        return graph != null ? graph.getLocationCount() : 0;
    }

    /**
     * Find shortest path through a sequence of waypoints.
     */
    public PathResult findPathThroughWaypoints(com.umdelivery.core.ds.MyLinkedList<String> waypoints) {
        if (graph == null) {
            log.warn("Graph not loaded, loading now...");
            loadGraph();
        }
        return dijkstra.findPathThroughWaypoints(graph, waypoints);
    }

    /**
     * Get the underlying campus graph (for advanced operations).
     */
    public CampusGraph getGraph() {
        return graph;
    }
}
