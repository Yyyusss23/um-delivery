package com.umdelivery.api.dto;

/**
 * Route plan for a driver with active orders.
 * All collections use arrays (not java.util).
 */
public class RoutePlanDTO {
    private RouteStepDTO nextStep;
    private RouteStepDTO[] sequence;
    private String[] immediatePath;
    private int totalDistanceM;
    private int estimatedTimeSec;
    private boolean found;

    public RoutePlanDTO() {
        this.found = false;
        this.sequence = new RouteStepDTO[0];
        this.immediatePath = new String[0];
    }

    public static RoutePlanDTO notFound() {
        return new RoutePlanDTO();
    }

    public RouteStepDTO getNextStep() {
        return nextStep;
    }

    public void setNextStep(RouteStepDTO nextStep) {
        this.nextStep = nextStep;
    }

    public RouteStepDTO[] getSequence() {
        return sequence;
    }

    public void setSequence(RouteStepDTO[] sequence) {
        this.sequence = sequence;
    }

    public String[] getImmediatePath() {
        return immediatePath;
    }

    public void setImmediatePath(String[] immediatePath) {
        this.immediatePath = immediatePath;
    }

    public int getTotalDistanceM() {
        return totalDistanceM;
    }

    public void setTotalDistanceM(int totalDistanceM) {
        this.totalDistanceM = totalDistanceM;
    }

    public int getEstimatedTimeSec() {
        return estimatedTimeSec;
    }

    public void setEstimatedTimeSec(int estimatedTimeSec) {
        this.estimatedTimeSec = estimatedTimeSec;
    }

    public boolean isFound() {
        return found;
    }

    public void setFound(boolean found) {
        this.found = found;
    }
}
