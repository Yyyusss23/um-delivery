package com.umdelivery.core.route;

import com.umdelivery.core.ds.MyArrayList;
import com.umdelivery.core.graph.PathResult;

/**
 * Internal result of route planning.
 * API layer converts this to DTO arrays.
 */
public class PlanResult {
    private RouteTask nextTask;
    private MyArrayList<RouteTask> bestSequence;
    private PathResult immediatePath;
    private int totalDistanceM;
    private int totalHops;
    private int estimatedTimeSec;
    private boolean found;

    private PlanResult() {
        this.found = false;
    }

    public static PlanResult notFound() {
        return new PlanResult();
    }

    public static PlanResult success(RouteTask nextTask, MyArrayList<RouteTask> sequence,
            PathResult immediatePath, int totalDistanceM, int totalHops) {
        PlanResult result = new PlanResult();
        result.found = true;
        result.nextTask = nextTask;
        result.bestSequence = sequence;
        result.immediatePath = immediatePath;
        result.totalDistanceM = totalDistanceM;
        result.totalHops = totalHops;
        result.estimatedTimeSec = (int) Math.ceil(totalDistanceM / 1.4);
        return result;
    }

    public boolean isFound() {
        return found;
    }

    public RouteTask getNextTask() {
        return nextTask;
    }

    public MyArrayList<RouteTask> getBestSequence() {
        return bestSequence;
    }

    public PathResult getImmediatePath() {
        return immediatePath;
    }

    public int getTotalDistanceM() {
        return totalDistanceM;
    }

    public int getTotalHops() {
        return totalHops;
    }

    public int getEstimatedTimeSec() {
        return estimatedTimeSec;
    }
}
