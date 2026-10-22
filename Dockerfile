FROM node:22-bookworm-slim AS web
WORKDIR /src/mobile
COPY mobile/package.json mobile/package-lock.json ./
RUN npm ci
COPY mobile/ .
ENV EXPO_PUBLIC_API_URL=/api
RUN npx expo export -p web

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY backend/IntelliGuard.API/ backend/IntelliGuard.API/
RUN dotnet publish backend/IntelliGuard.API/IntelliGuard.API.csproj -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        python3 \
        python3-venv \
        tesseract-ocr \
    && rm -rf /var/lib/apt/lists/* \
    && python3 -m venv /opt/ocr
COPY ai-service/requirements.txt /tmp/requirements.txt
RUN /opt/ocr/bin/pip install --no-cache-dir -r /tmp/requirements.txt
COPY ai-service/app.py /opt/ocr/app.py
WORKDIR /app
COPY --from=api /out .
COPY --from=web /src/mobile/dist ./wwwroot
COPY docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
ENV ASPNETCORE_HTTP_PORTS=8080 \
    OcrService__BaseUrl=http://127.0.0.1:5001
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
