package com.umdelivery.api.service;

import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.graph.PathResult;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class FareServiceTest {

    // A fake map: it always returns the route we give it
    static class FakeRoutingService extends GraphRoutingService {
        private final PathResult route;

        FakeRoutingService(PathResult route) {
            super(null);
            this.route = route;
        }

        @Override
        public PathResult findShortestDistancePath(String from, String to) {
            return route;
        }
    }

    @Test
    void fareFor1500MetresIsRm3_20() {
        MyLinkedList<String> path = new MyLinkedList<>();
        path.addLast("LIB");
        path.addLast("KK12");
        FareService fareService = new FareService(new FakeRoutingService(new PathResult(path, 1500)));

        assertEquals(new BigDecimal("3.20"), fareService.calculateFare("LIB", "KK12"));
    }

    @Test
    void noRouteShowsError() {
        FareService fareService = new FareService(new FakeRoutingService(PathResult.notFound()));

        assertThrows(IllegalStateException.class, () -> fareService.calculateFare("LIB", "GYM"));
    }
}