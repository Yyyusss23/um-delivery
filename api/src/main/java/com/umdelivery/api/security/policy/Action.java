package com.umdelivery.api.security.policy;

public enum Action {
    VIEW,
    VIEW_LIST,
    CREATE,
    UPDATE,
    DELETE,

    // Order specific
    CANCEL,
    ASSIGN,
    UNASSIGN,
    TRACK,
    RATE,
    UPDATE_STATUS,
    COMPLETE,

    // Driver specific
    RESOLVE_UPDATE,
    MANAGE, // Approve/Ban
    VIEW_ORDERS, // For driver seeing assigned orders
    VIEW_RATINGS,
    VIEW_BIDS,

    // Bid specific
    PLACE_BID,
    ACCEPT_BID,
    REJECT_BID
}
