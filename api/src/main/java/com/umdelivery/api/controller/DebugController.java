package com.umdelivery.api.controller;

import com.umdelivery.api.service.PersistenceService;
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.ds.MyLinkedList;
import org.springframework.web.bind.annotation.*;
import java.util.stream.Collectors;
import java.util.List;
import java.util.ArrayList;

@RestController
@RequestMapping("/debug")
public class DebugController {

    private final PersistenceService persistenceService;

    public DebugController(PersistenceService persistenceService) {
        this.persistenceService = persistenceService;
    }

    @GetMapping("/route")
    public String checkRoute(@RequestParam("from") String from, @RequestParam("to") String to) {
        CampusGraph graph = persistenceService.buildGraphFromDb();

        StringBuilder sb = new StringBuilder();
        sb.append("Graph Nodes: ").append(graph.getLocationCount()).append("\n");
        sb.append("From: ").append(from).append(" (Exists: ").append(graph.hasLocation(from)).append(")\n");
        sb.append("To: ").append(to).append(" (Exists: ").append(graph.hasLocation(to)).append(")\n");

        if (!graph.hasLocation(from) || !graph.hasLocation(to)) {
            return sb.toString();
        }

        // Check neighbors of From
        MyLinkedList<com.umdelivery.core.model.Edge> neighbors = graph.getNeighbors(from);
        sb.append("Neighbors of ").append(from).append(": ");
        for (com.umdelivery.core.model.Edge e : neighbors) {
            sb.append(e.getDestination()).append(" (").append(e.getDistance()).append("), ");
        }
        sb.append("\n");

        com.umdelivery.core.graph.DijkstraShortestPath dijkstra = new com.umdelivery.core.graph.DijkstraShortestPath();
        PathResult result = dijkstra.findShortestPath(graph, from, to);

        sb.append("Reachable: ").append(result.isReachable()).append("\n");
        sb.append("Distance: ").append(result.getTotalDistance()).append("\n");
        sb.append("Path: ");
        if (result.getPath() != null) {
            for (String s : result.getPath()) {
                sb.append(s).append(" -> ");
            }
        }

        return sb.toString();
    }

    @GetMapping("/graph")
    public String dumpGraph() {
        CampusGraph graph = persistenceService.buildGraphFromDb();
        StringBuilder sb = new StringBuilder();
        for (String loc : graph.getAllLocations()) {
            sb.append(loc).append(" -> ");
            for (com.umdelivery.core.model.Edge e : graph.getNeighbors(loc)) {
                sb.append(e.getDestination()).append(", ");
            }
            sb.append("\n");
        }
        return sb.toString();
    }
}
