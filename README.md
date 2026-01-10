# UM Campus Food Delivery Management System

A Maven multi-module monorepo for a campus food delivery management system, implementing custom data structures and algorithms.

## Project Structure

```
um-delivery/
├── pom.xml              # Parent POM
├── core/                # Core domain logic (plain Java)
│   └── src/main/java/com/umdelivery/core/
│       ├── model/       # DeliveryOrder, Rider, Edge, enums
│       ├── ds/          # MyLinkedList, Node
│       ├── graph/       # CampusGraph, DijkstraShortestPath, PathResult
│       ├── store/       # OrderStore, RiderStore
│       ├── service/     # DispatchService
│       └── App.java     # Console menu entry point
├── api/                 # Spring Boot REST API
│   └── src/main/java/com/umdelivery/api/
│       ├── config/      # Bean configuration
│       └── controller/  # REST controllers
└── web/                 # Placeholder for Next.js frontend
```

## Data Structures & Algorithms

| Component | Implementation | Time Complexity |
|-----------|----------------|-----------------|
| Graph | `HashMap<String, List<Edge>>` (adjacency list, **undirected**) | Add: O(1), Neighbors: O(1) |
| Priority Queue | `PriorityQueue<DeliveryOrder>` with **lazy deletion** | Insert: O(log n), Poll: O(log n) |
| Order Lookup | `HashMap<String, DeliveryOrder>` | Get/Put: O(1) average |
| Rider Lookup | `HashMap<String, Rider>` | Get/Put: O(1) average |
| Order History | Custom `MyLinkedList<T>` (doubly-linked) | Add: O(1), Traverse: O(n) |
| **Shortest Path** | **Dijkstra algorithm** (weighted graph, PQ-based) | **O(E log V)** |

### Key Design Decisions

1. **Undirected Routes**: `addRoute(A, B, d)` adds edges in both directions (A↔B) since campus paths are bidirectional.

2. **Lazy Deletion for PriorityQueue**: Instead of removing cancelled/assigned orders from the PQ (which is O(n)), we skip them during polling:
   ```java
   while (!pendingQueue.isEmpty()) {
       DeliveryOrder o = pendingQueue.poll();
       if (o.getStatus() == OrderStatus.PENDING) {
           return o;  // Only return if still PENDING
       }
       // Otherwise skip - order was cancelled/assigned
   }
   ```
   This is a common industry technique that keeps dispatch logic correct and efficient.

## Build & Run

### Prerequisites
- Java 17+
- Maven 3.6+

### Build All Modules
```bash
mvn -q -DskipTests package
```

### Database Setup (Docker)
**IMPORTANT:** On first use (or if you encounter "role does not exist" errors), you must reset the database volume:

```bash
docker compose down -v
docker compose up -d
```

### Run Console Demo (Core Module)
```bash
mvn -pl core exec:java
```

The console demo includes seed data:
- 10 campus locations with connecting routes
- 3 riders at different locations
- 3 sample orders

### Run REST API (API Module)
```bash
mvn -pl api spring-boot:run
```

The API runs on http://localhost:8080

## REST API Endpoints

### Locations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/locations` | Get all locations with routes |
| POST | `/locations` | Add a location `{"name": "New Location"}` |
| POST | `/locations/routes` | Add a route `{"from": "A", "to": "B", "distance": 100}` |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/orders` | Get all orders (optional `?status=PENDING`) |
| GET | `/orders/{id}` | Get order by ID |
| POST | `/orders` | Create order |
| POST | `/orders/{id}/assign?riderId=...` | Assign to rider |
| POST | `/orders/{id}/complete` | Mark as delivered |
| POST | `/orders/{id}/cancel` | Cancel order |

### Riders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/riders` | Get all riders (optional `?status=AVAILABLE`) |
| GET | `/riders/{id}` | Get rider by ID |
| POST | `/riders` | Add rider `{"riderId": "R004", "name": "John", "currentLocation": "Main Gate"}` |

## Example API Usage

```bash
# Create an order
curl -X POST http://localhost:8080/orders \
  -H "Content-Type: application/json" \
  -d '{"orderId":"ORD100","studentName":"Alice","pickupLocation":"Cafeteria","deliveryLocation":"Hostel A","priority":1}'

# Assign order to rider
curl -X POST "http://localhost:8080/orders/ORD100/assign?riderId=R001"

# Complete the order
curl -X POST http://localhost:8080/orders/ORD100/complete
```

## Online Deployment (Live Demo)

This project is ready for deployment on **Neon (DB)**, **Render (API)**, and **Vercel (Frontend)**.

### 1. Database (Neon)
1. Create a project in [Neon Console](https://console.neon.tech).
2. Create a database named `umdelivery`.
3. Copy the **Connection String** (e.g., `postgres://user:pass@ep-xyz.aws.neon.tech/umdelivery`).

### 2. Backend API (Render)
1. Create a **New Web Service** connected to your repo.
2. **Runtime**: Docker (it will use `api/Dockerfile`).
3. **Environment Variables**:
    - `SPRING_DATASOURCE_URL`: `jdbc:postgresql://<your-neon-host>/umdelivery?sslmode=require`
    - `SPRING_DATASOURCE_USERNAME`: `<your-neon-user>`
    - `SPRING_DATASOURCE_PASSWORD`: `<your-neon-pass>`
    - `FRONTEND_ORIGIN`: `https://<your-vercel-app>.vercel.app` (add `http://localhost:3000` for testing)
4. **Health Check Path**: `/stats`

### 3. Frontend (Vercel)
1. Import `web/um-delivery-web` as a project.
2. **Environment Variables**:
    - `NEXT_PUBLIC_API_BASE_URL`: `https://<your-render-app>.onrender.com`
3. Deploy!

### Local Development Configuration
1. Copy `.env.example` to `.env.local` in `web/um-delivery-web/`:
   ```bash
   cp web/um-delivery-web/.env.example web/um-delivery-web/.env.local
   ```
2. Restart the dev server (`npm run dev`).


### 4. Lecturer Demo Script
1. Open the Vercel URL.
2. **Dashboard**: Show real-time stats (fetched from Render → Neon).
3. **Orders**: Create a new order (e.g., "Student A" at "Library" to "Hostel").
4. **Dispatch**: Go to Dispatch tab, select the order.
    - Click a Rider.
    - **Observe**: The API calculates the shortest path (Dijkstra) and assigns it.
5. **Database**: Use a conceptual check (start/stop API) to show data persists.
