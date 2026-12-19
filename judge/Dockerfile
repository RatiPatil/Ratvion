FROM debian:bookworm-slim AS toolchain
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jdk-headless python3 g++ \
 && rm -rf /var/lib/apt/lists/* /var/cache/apt/* \
 && ln -s "$(dirname "$(dirname "$(readlink -f /usr/bin/java)")")" /jdk \
 && mkdir -p /work /dev && touch /empty

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-seccomp \
 && rm -rf /var/lib/apt/lists/*
COPY --from=toolchain / /box/
RUN mkdir -p /box/dev && touch /box/dev/null && chmod 444 /box/dev/null
COPY service.py /service.py
ENTRYPOINT ["/usr/bin/python3","-I","-B","/service.py"]
