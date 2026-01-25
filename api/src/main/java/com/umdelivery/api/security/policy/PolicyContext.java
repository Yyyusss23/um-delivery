package com.umdelivery.api.security.policy;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.UserEntity;
import java.util.Optional;

public class PolicyContext {
    private final UserEntity user;
    private final DriverEntity driverProfile;
    private final boolean isAdmin;

    public PolicyContext(UserEntity user, DriverEntity driverProfile, boolean isAdmin) {
        this.user = user;
        this.driverProfile = driverProfile;
        this.isAdmin = isAdmin;
    }

    public static PolicyContext anonymous() {
        return new PolicyContext(null, null, false);
    }

    public Optional<UserEntity> getUser() {
        return Optional.ofNullable(user);
    }

    public Optional<DriverEntity> getDriverProfile() {
        return Optional.ofNullable(driverProfile);
    }

    public boolean isAdmin() {
        return isAdmin;
    }

    public boolean isAuthenticated() {
        return user != null;
    }
}
