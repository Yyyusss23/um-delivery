package com.umdelivery.api.security.policy;

public record PolicyResult(boolean allowed, String reason) {
    public static PolicyResult success() {
        return new PolicyResult(true, "ALLOWED");
    }

    public static PolicyResult failure(String reason) {
        return new PolicyResult(false, reason);
    }

    // Legacy support helpful for incremental migration if needed, but we will
    // migrate all.
}
