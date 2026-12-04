# Flood Relief Planner: one container serves the React app and the Python API.

# 1) Build the web app
FROM node:20-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

# 2) Run the planner (standard library; the Anthropic SDK only for the optional Claude provider)
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 HOST=0.0.0.0 PORT=8000
RUN pip install --no-cache-dir anthropic
COPY *.py ./
COPY data/partners.json data/partners.json
COPY samples/ samples/
COPY --from=web /web/dist web/dist
EXPOSE 8000
CMD ["python", "server.py"]
