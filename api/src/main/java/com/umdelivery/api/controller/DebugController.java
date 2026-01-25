package com.umdelivery.api.controller;

import com.umdelivery.api.service.PersistenceService;
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.ds.MyLinkedList;
import org.springframework.web.bind.annotation.*;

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
        com.umdelivery.core.ds.MyIterator<com.umdelivery.core.model.Edge> it = neighbors.iterator();
        while (it.hasNext()) {
            com.umdelivery.core.model.Edge e = it.next();
            sb.append(e.getDestination()).append(" (").append(e.getDistance()).append("), ");
        }
        sb.append("\n");

        com.umdelivery.core.graph.DijkstraShortestPath dijkstra = new com.umdelivery.core.graph.DijkstraShortestPath();
        PathResult result = dijkstra.findShortestPath(graph, from, to);

        sb.append("Reachable: ").append(result.isReachable()).append("\n");
        sb.append("Distance: ").append(result.getTotalDistance()).append("\n");
        sb.append("Path: ");
        if (result.getPath() != null) {
            com.umdelivery.core.ds.MyIterator<String> pathIt = result.getPath().iterator();
            while (pathIt.hasNext()) {
                sb.append(pathIt.next()).append(" -> ");
            }
        }

        return sb.toString();
    }

    @GetMapping("/graph")
    public String dumpGraph() {
        CampusGraph graph = persistenceService.buildGraphFromDb();
        StringBuilder sb = new StringBuilder();
        com.umdelivery.core.ds.MyIterator<String> locIt = graph.getAllLocations().iterator();
        while (locIt.hasNext()) {
            String loc = locIt.next();
            sb.append(loc).append(" -> ");
            com.umdelivery.core.ds.MyIterator<com.umdelivery.core.model.Edge> edgeIt = graph.getNeighbors(loc)
                    .iterator();
            while (edgeIt.hasNext()) {
                com.umdelivery.core.model.Edge e = edgeIt.next();
                sb.append(e.getDestination()).append(", ");
            }
            sb.append("\n");
        }
        return sb.toString();
    }
}
