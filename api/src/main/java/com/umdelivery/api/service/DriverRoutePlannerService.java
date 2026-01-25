package com.umdelivery.api.service;

import com.umdelivery.api.dto.RoutePlanDTO;
import com.umdelivery.api.dto.RouteStepDTO;
import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.core.ds.MyArrayList;
import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyIterator;
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.core.route.RouteTask;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * Plans optimal routes for drivers with active orders.
 * Uses custom data structures for caching and backtracking.
 */
@Service
public class DriverRoutePlannerService {
    private static final Logger log = LoggerFactory.getLogger(DriverRoutePlannerService.class);
    private static final int INF = Integer.MAX_VALUE / 4;

    private final DriverRepository driverRepository;
    private final OrderRepository orderRepository;
    private final GraphRoutingService graphRouting;

    public DriverRoutePlannerService(DriverRepository driverRepository,
            OrderRepository orderRepository,
            GraphRoutingService graphRouting) {
        this.driverRepository = driverRepository;
        this.orderRepository = orderRepository;
        this.graphRouting = graphRouting;
    }

    /**
     * Plan route for a driver.
     * 
     * @param driverId Driver ID
     * @param fastMode If true, uses BFS (hop-based); otherwise Dijkstra
     *                 (distance-based)
     */
    public RoutePlanDTO planRoute(UUID driverId, boolean fastMode) {
        // Load driver
        DriverEntity driver = driverRepository.findById(driverId).orElse(null);
        if (driver == null) {
            log.warn("Driver not found: {}", driverId);
            return RoutePlanDTO.notFound();
        }

        // Get driver's current location
        String driverLoc = driver.getCurrentLocation() != null
                ? driver.getCurrentLocation().getCode()
                : null;
        if (driverLoc == null || driverLoc.isBlank()) {
            log.warn("Driver {} has no current location", driverId);
            return RoutePlanDTO.notFound();
        }

        // Load active orders (max 3)
        List<OrderEntity> activeOrders = orderRepository.findActiveByDriver(driver);
        if (activeOrders.isEmpty()) {
            log.info("Driver {} has no active orders", driverId);
            return RoutePlanDTO.notFound();
        }

        // Build tasks from orders
        MyArrayList<RouteTask> tasks = buildTasks(activeOrders);
        if (tasks.isEmpty()) {
            return RoutePlanDTO.notFound();
        }

        // Build node set for caching
        MyArrayList<String> nodes = new MyArrayList<>();
        nodes.add(driverLoc);
        for (int i = 0; i < tasks.size(); i++) {
            String loc = tasks.get(i).getLocationCode();
            if (!containsNode(nodes, loc)) {
                nodes.add(loc);
            }
        }

        // Build distance and hop caches
        MyHashMap<String, Integer> distCache = new MyHashMap<>();
        MyHashMap<String, Integer> hopCache = new MyHashMap<>();
        MyHashMap<String, PathResult> pathCache = new MyHashMap<>();
        buildCaches(nodes, distCache, hopCache, pathCache, fastMode);

        // Find best next task
        RouteTask bestNext = findBestNextTask(driverLoc, tasks, distCache, hopCache, fastMode);
        if (bestNext == null) {
            return RoutePlanDTO.notFound();
        }

        // Get path to best next task
        String pathKey = driverLoc + "->" + bestNext.getLocationCode();
        int nextCost = fastMode ? hopCache.getOrDefault(pathKey, INF) : distCache.getOrDefault(pathKey, INF);
        if (nextCost >= INF) {
            log.warn("Route plan failed: unreachable next task {}", bestNext.getLocationCode());
            return RoutePlanDTO.notFound();
        }

        PathResult immediatePath = pathCache.get(pathKey);

        // Find best sequence via backtracking
        MyArrayList<RouteTask> bestSequence = new MyArrayList<>();
        int[] bestCost = { INF };
        findBestSequence(driverLoc, tasks, distCache, hopCache, fastMode,
                new MyHashMap<>(), new MyArrayList<>(), 0, bestCost, bestSequence);

        if (bestCost[0] >= INF) {
            log.warn("Route plan failed: unreachable sequence");
            return RoutePlanDTO.notFound();
        }

        // Convert to DTO
        return convertToDTO(driverLoc, bestNext, bestSequence, immediatePath,
                distCache, hopCache);
    }

    /**
     * Build PICKUP/DELIVER tasks from active orders.
     */
    private MyArrayList<RouteTask> buildTasks(List<OrderEntity> orders) {
        MyArrayList<RouteTask> tasks = new MyArrayList<>();

        for (OrderEntity order : orders) {
            String orderId = order.getId().toString();
            String status = order.getStatus();

            // If not picked up yet, add PICKUP task
            if ("assigned".equals(status)) {
                String pickupLoc = order.getPickupLocation() != null
                        ? order.getPickupLocation().getCode()
                        : null;
                if (pickupLoc != null) {
                    tasks.add(new RouteTask(orderId, RouteTask.TYPE_PICKUP, pickupLoc));
                }
            }

            // Add DELIVER task (unless already delivered)
            if (!"delivered".equals(status) && !"cancelled".equals(status)) {
                String deliverLoc = order.getDeliveryLocation() != null
                        ? order.getDeliveryLocation().getCode()
                        : null;
                if (deliverLoc != null) {
                    tasks.add(new RouteTask(orderId, RouteTask.TYPE_DELIVER, deliverLoc));
                }
            }
        }

        return tasks;
    }

    /**
     * Build distance and hop caches for all node pairs.
     */
    private void buildCaches(MyArrayList<String> nodes,
            MyHashMap<String, Integer> distCache,
            MyHashMap<String, Integer> hopCache,
            MyHashMap<String, PathResult> pathCache,
            boolean fastMode) {

        for (int i = 0; i < nodes.size(); i++) {
            for (int j = 0; j < nodes.size(); j++) {
                String from = nodes.get(i);
                String to = nodes.get(j);
                String key = from + "->" + to;

                if (from.equals(to)) {
                    distCache.put(key, 0);
                    hopCache.put(key, 0);
                    continue;
                }

                PathResult pr = fastMode
                        ? graphRouting.findFewestHopsPath(from, to)
                        : graphRouting.findShortestDistancePath(from, to);

                if (pr != null && pr.isReachable()) {
                    distCache.put(key, pr.getTotalDistance());
                    hopCache.put(key, pr.getPath().size() - 1);
                    pathCache.put(key, pr);
                } else {
                    distCache.put(key, INF);
                    hopCache.put(key, INF);
                }
            }
        }
    }

    /**
     * Find the best next task from current position.
     */
    private RouteTask findBestNextTask(String currentLoc, MyArrayList<RouteTask> tasks,
            MyHashMap<String, Integer> distCache,
            MyHashMap<String, Integer> hopCache,
            boolean fastMode) {

        RouteTask best = null;
        int bestScore = INF;

        // Track which orders have been picked up (for feasibility)
        MyHashMap<String, Boolean> pickedUp = new MyHashMap<>();

        // First pass: mark orders that don't need pickup as "picked up"
        for (int i = 0; i < tasks.size(); i++) {
            RouteTask t = tasks.get(i);
            if (t.isDeliver()) {
                // Check if there's a corresponding pickup task
                boolean hasPickup = false;
                for (int j = 0; j < tasks.size(); j++) {
                    RouteTask other = tasks.get(j);
                    if (other.isPickup() && other.getOrderId().equals(t.getOrderId())) {
                        hasPickup = true;
                        break;
                    }
                }
                if (!hasPickup) {
                    // Order already picked up
                    pickedUp.put(t.getOrderId(), true);
                }
            }
        }

        // Find valid candidates
        for (int i = 0; i < tasks.size(); i++) {
            RouteTask task = tasks.get(i);

            // Check if task is allowed
            if (task.isDeliver()) {
                Boolean picked = pickedUp.get(task.getOrderId());
                if (picked == null || !picked) {
                    continue; // Can't deliver before pickup
                }
            }

            String key = currentLoc + "->" + task.getLocationCode();
            int score = fastMode ? hopCache.getOrDefault(key, INF) : distCache.getOrDefault(key, INF);

            if (score < bestScore) {
                bestScore = score;
                best = task;
            } else if (score == bestScore && best != null) {
                // Tie-breaker: prefer PICKUP over DELIVER
                if (task.isPickup() && best.isDeliver()) {
                    best = task;
                } else if (task.getType().equals(best.getType())) {
                    if (task.getOrderId().compareTo(best.getOrderId()) < 0) {
                        best = task;
                    } else if (task.getOrderId().equals(best.getOrderId())) {
                        // Tie-breaker: lexicographic locationCode (rare but stable)
                        if (task.getLocationCode().compareTo(best.getLocationCode()) < 0) {
                            best = task;
                        }
                    }
                }
            }

            // Mark pickup as done if it's a pickup task (for next iteration)
            if (task.isPickup()) {
                pickedUp.put(task.getOrderId(), true);
            }
        }

        return best;
    }

    /**
     * Backtracking to find optimal sequence.
     */
    private void findBestSequence(String currentLoc, MyArrayList<RouteTask> allTasks,
            MyHashMap<String, Integer> distCache,
            MyHashMap<String, Integer> hopCache,
            boolean fastMode,
            MyHashMap<String, Boolean> pickedUp,
            MyArrayList<RouteTask> currentSeq,
            int currentCost,
            int[] bestCost,
            MyArrayList<RouteTask> bestSeq) {

        // Pruning
        if (currentCost >= bestCost[0]) {
            return;
        }

        // Base case: all tasks done
        if (currentSeq.size() == allTasks.size()) {
            if (currentCost < bestCost[0]) {
                bestCost[0] = currentCost;
                bestSeq.clear();
                for (int i = 0; i < currentSeq.size(); i++) {
                    bestSeq.add(currentSeq.get(i));
                }
            }
            return;
        }

        // Try each remaining task
        for (int i = 0; i < allTasks.size(); i++) {
            RouteTask task = allTasks.get(i);

            // Skip if already in sequence
            if (containsTask(currentSeq, task)) {
                continue;
            }

            // Check constraints
            if (task.isDeliver()) {
                Boolean picked = pickedUp.get(task.getOrderId());
                if (picked == null || !picked) {
                    continue; // Must pickup first
                }
            }

            // Calculate cost to this task
            String key = currentLoc + "->" + task.getLocationCode();
            int stepCost = fastMode
                    ? hopCache.getOrDefault(key, INF)
                    : distCache.getOrDefault(key, INF);

            // Recurse
            currentSeq.add(task);
            if (task.isPickup()) {
                pickedUp.put(task.getOrderId(), true);
            }

            findBestSequence(task.getLocationCode(), allTasks, distCache, hopCache, fastMode,
                    pickedUp, currentSeq, currentCost + stepCost, bestCost, bestSeq);

            // Backtrack
            currentSeq.remove(currentSeq.size() - 1);
            if (task.isPickup()) {
                pickedUp.put(task.getOrderId(), false);
            }
        }
    }

    /**
     * Convert internal result to DTO.
     */
    private RoutePlanDTO convertToDTO(String driverLoc, RouteTask nextTask,
            MyArrayList<RouteTask> sequence, PathResult immediatePath,
            MyHashMap<String, Integer> distCache,
            MyHashMap<String, Integer> hopCache) {

        RoutePlanDTO dto = new RoutePlanDTO();
        dto.setFound(true);

        // Next step
        String nextKey = driverLoc + "->" + nextTask.getLocationCode();
        int nextDist = distCache.getOrDefault(nextKey, 0);
        int nextHops = hopCache.getOrDefault(nextKey, 0);
        dto.setNextStep(new RouteStepDTO(
                nextTask.getOrderId(),
                nextTask.getType(),
                nextTask.getLocationCode(),
                nextDist,
                nextHops));

        // Immediate path
        if (immediatePath != null && immediatePath.isReachable()) {
            MyIterator<String> pathIt = immediatePath.getPath().iterator();
            String[] pathArr = new String[immediatePath.getPath().size()];
            int idx = 0;
            while (pathIt.hasNext()) {
                pathArr[idx++] = pathIt.next();
            }
            dto.setImmediatePath(pathArr);
        }

        // Full sequence
        RouteStepDTO[] seqArr = new RouteStepDTO[sequence.size()];
        String prevLoc = driverLoc;
        int totalDist = 0;
        for (int i = 0; i < sequence.size(); i++) {
            RouteTask task = sequence.get(i);
            String key = prevLoc + "->" + task.getLocationCode();
            int dist = distCache.getOrDefault(key, 0);
            int hops = hopCache.getOrDefault(key, 0);
            totalDist += dist;

            seqArr[i] = new RouteStepDTO(
                    task.getOrderId(),
                    task.getType(),
                    task.getLocationCode(),
                    dist,
                    hops);

            prevLoc = task.getLocationCode();
        }
        dto.setSequence(seqArr);
        dto.setTotalDistanceM(totalDist);
        dto.setEstimatedTimeSec((int) Math.ceil(totalDist / 1.4));

        return dto;
    }

    // Helper methods
    private boolean containsNode(MyArrayList<String> nodes, String loc) {
        for (int i = 0; i < nodes.size(); i++) {
            if (nodes.get(i).equals(loc)) {
                return true;
            }
        }
        return false;
    }

    private boolean containsTask(MyArrayList<RouteTask> seq, RouteTask task) {
        for (int i = 0; i < seq.size(); i++) {
            RouteTask t = seq.get(i);
            if (t.getOrderId().equals(task.getOrderId()) && t.getType().equals(task.getType())) {
                return true;
            }
        }
        return false;
    }
}
