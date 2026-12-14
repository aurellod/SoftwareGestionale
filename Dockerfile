# Immagine unica per la messa online: l'API ASP.NET serve anche l'app React.
# Si costruisce dalla cartella principale del repository:  docker build -t gestionale .

# 1. Frontend: Node costruisce i file statici (dist)
FROM node:26-alpine AS frontend
WORKDIR /web
COPY src/Gestionale.Web/package.json src/Gestionale.Web/package-lock.json ./
RUN npm ci
COPY src/Gestionale.Web/ ./
RUN npm run build

# 2. Backend: l'SDK .NET compila e pubblica l'API.
#    ReadyToRun: il codice è già compilato per Linux x64, così l'avvio pesa meno sulla CPU
#    (l'istanza gratuita di Koyeb ha 0,1 vCPU e si riaccende dopo ogni pausa)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY src/Gestionale.Api/Gestionale.Api.csproj Gestionale.Api/
RUN dotnet restore Gestionale.Api/Gestionale.Api.csproj -r linux-x64 -p:PublishReadyToRun=true
COPY src/Gestionale.Api/ Gestionale.Api/
RUN dotnet publish Gestionale.Api/Gestionale.Api.csproj -c Release -r linux-x64 --self-contained false \
    -p:PublishReadyToRun=true -o /app --no-restore

# 3. Immagine finale: solo il runtime ASP.NET, l'API e i file dell'app in wwwroot
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /app ./
COPY --from=frontend /web/dist ./wwwroot

# Porta interna 8080; il provider ci mette davanti il suo HTTPS.
# FORWARDEDHEADERS: l'API capisce che la richiesta originale era in https (serve al cookie Secure)
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
EXPOSE 8080

# Si esegue con l'utente senza privilegi già presente nell'immagine Microsoft
USER $APP_UID
ENTRYPOINT ["dotnet", "Gestionale.Api.dll"]
