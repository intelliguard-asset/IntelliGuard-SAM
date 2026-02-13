FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
WORKDIR /app
EXPOSE 5000

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["IntelliGuard.API.csproj", "./"]
RUN dotnet restore "IntelliGuard.API.csproj"
COPY . .
RUN dotnet build "IntelliGuard.API.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "IntelliGuard.API.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "IntelliGuard.API.dll"]
