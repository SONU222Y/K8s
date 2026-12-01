# Stage 1 — run the content pipeline + validation gate (fails the image build on gate errors)
FROM python:3.12-slim AS build
WORKDIR /src
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY content ./content
COPY pipeline ./pipeline
COPY site ./site
RUN python3 -m unittest discover -s pipeline/tests && python3 pipeline/build.py

# Stage 2 — static site on unprivileged nginx (listens on 8080, runs as uid 101)
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/site /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
