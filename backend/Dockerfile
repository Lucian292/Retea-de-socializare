FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY SocialNetwork.sln ./
COPY src/SocialNetwork.API/SocialNetwork.API.csproj src/SocialNetwork.API/
COPY src/SocialNetwork.Application/SocialNetwork.Application.csproj src/SocialNetwork.Application/
COPY src/SocialNetwork.Domain/SocialNetwork.Domain.csproj src/SocialNetwork.Domain/
COPY src/SocialNetwork.Infrastructure/SocialNetwork.Infrastructure.csproj src/SocialNetwork.Infrastructure/

RUN dotnet restore src/SocialNetwork.API/SocialNetwork.API.csproj

COPY src ./src
RUN dotnet publish src/SocialNetwork.API/SocialNetwork.API.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

RUN mkdir -p /app/uploads

COPY --from=build /app/publish ./

ENTRYPOINT ["dotnet", "SocialNetwork.API.dll"]
