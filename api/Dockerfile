# Build stage
# Build stage
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY core/pom.xml core/pom.xml
COPY api/pom.xml api/pom.xml
# Pre-download dependencies (Removed go-offline to improve reliability)
# RUN mvn dependency:go-offline -B

COPY core/src core/src
COPY api/src api/src
# Package the application (skipping tests for speed in CI/CD)
RUN mvn clean package -DskipTests

# Run stage
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/api/target/api-1.0.0.jar app.jar

# Render sets PORT env variable. We map it to server.port
ENV SERVER_PORT=${PORT:-8080}

EXPOSE ${SERVER_PORT}

ENTRYPOINT ["java", "-jar", "app.jar"]
