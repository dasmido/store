# ---- Build stage ----
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /workspace/app

# Copy only pom to leverage Docker layer caching for dependencies
COPY pom.xml .
RUN mvn -B -DskipTests dependency:go-offline

# Copy source and build
COPY src ./src
RUN mvn -B -DskipTests package

# ---- Runtime stage ----
FROM eclipse-temurin:17-jre-jammy AS runtime
ENV TZ=UTC \
    LANG=C.UTF-8 \
    LC_ALL=C.UTF-8 \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:InitialRAMPercentage=50 -Djava.security.egd=file:/dev/./urandom"

WORKDIR /app

# Create non-root user
RUN useradd -r -u 1001 spring && chown -R spring:spring /app

# Copy the fat jar from the build stage
ARG JAR_FILE=/workspace/app/target/*.jar
COPY --from=build ${JAR_FILE} /app/app.jar

USER spring
EXPOSE 8080

# Use sh -c so JAVA_OPTS are expanded
ENTRYPOINT ["sh","-c","exec java $JAVA_OPTS -jar /app/app.jar"]
