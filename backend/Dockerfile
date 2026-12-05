# Multi-stage: tầng build có JDK+Maven, tầng runtime chỉ có JRE.
# Ảnh cuối không chứa JDK, mã nguồn hay ~/.m2.

# ---------- TẦNG 1: BUILD ----------
FROM eclipse-temurin:21-jdk-alpine AS build

WORKDIR /build

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

RUN chmod +x mvnw

RUN ./mvnw -B dependency:go-offline

# go-offline không tải các annotation processor khai trong annotationProcessorPaths (lombok-mapstruct-binding,
# mapstruct-processor), nên bước build bên dưới lần nào cũng gọi Maven Central và hỏng khi bị chặn (429). Đóng gói
# thử một lớp rỗng để mọi thứ bước build cần nằm trong tầng được cache này; chỉ tải lại khi pom.xml đổi.
RUN mkdir -p src/main/java \
 && echo 'class Warmup { public static void main(String[] args) {} }' > src/main/java/Warmup.java \
 && ./mvnw -B package -DskipTests \
 && rm -rf src target

COPY src/ src/

# Bỏ test: đã chạy ở job 3 của CI, và Testcontainers cần Docker-in-Docker.
RUN ./mvnw -B clean package -DskipTests

RUN cp target/*.jar /build/app.jar

# ---------- TẦNG 2: RUNTIME ----------
# Không dùng Alpine: Azure Speech SDK mang thư viện native build cho glibc,
# cần libstdc++ và OpenSSL, nên không nạp được trên musl (lỗi
# "libstdc++.so.6: No such file or directory" khi chấm Shadowing).
FROM eclipse-temurin:21-jre-jammy AS runtime

# curl cho HEALTHCHECK; libstdc++6, libssl3, ca-certificates cho Speech SDK;
# espeak-ng tạo IPA Mỹ khi giáo viên tạo bài từ YouTube.
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl libstdc++6 libssl3 ca-certificates espeak-ng \
 && rm -rf /var/lib/apt/lists/*

# Chạy bằng user thường, không phải root.
RUN groupadd --system lingualoop \
 && useradd --system --gid lingualoop --no-create-home lingualoop

WORKDIR /app

COPY --from=build --chown=lingualoop:lingualoop /build/app.jar /app/app.jar

USER lingualoop

EXPOSE 8080

ENV SPRING_PROFILES_ACTIVE=prod

# start-period=60s: chừa thời gian Spring Boot khởi động, chưa tính là unhealthy.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl -fsS http://localhost:8080/actuator/health || exit 1

# Exec form: java là PID 1, nhận SIGTERM để shutdown mượt.
# MaxRAMPercentage=75.0: mặc định JVM chỉ lấy 25% RAM container làm heap.
ENTRYPOINT ["java", \
  "-XX:MaxRAMPercentage=75.0", \
  "-jar", "/app/app.jar"]
