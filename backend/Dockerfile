FROM node:22-bookworm-slim AS directory
WORKDIR /data
RUN npm install --ignore-scripts --no-audit --no-fund india-pincode-lookup@1.0.3
COPY postal.cjs .
RUN node postal.cjs
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
COPY src src
RUN mvn -B package -DskipTests
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/target/platform-0.1.0-SNAPSHOT.jar app.jar
COPY --from=directory /postal /app/postal
USER 10001
ENTRYPOINT ["java","-jar","app.jar"]
