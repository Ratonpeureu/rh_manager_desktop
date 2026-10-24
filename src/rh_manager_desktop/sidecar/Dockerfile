FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    python3 python3-pip python3-venv \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

COPY requirements.txt .
RUN python3 -m venv /venv && \
    /venv/bin/pip install --upgrade pip && \
    /venv/bin/pip install -r requirements.txt pyinstaller

COPY main.py .

CMD ["/venv/bin/pyinstaller", "--onefile", "--name", "sidecar", \
     "--add-data", "/src/dist:dist", "main.py"]