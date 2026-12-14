using Gestionale.Api.Data;
using Gestionale.Api.Servizi;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// Login: acceso online (appsettings.json), spento in sviluppo (appsettings.Development.json)
var accessoAttivo = builder.Configuration.GetValue("Accesso:Attivo", true);

// Database: la stringa arriva dai segreti in sviluppo, dalle variabili d'ambiente in produzione
var connectionString = builder.Configuration.GetConnectionString("Gestionale")
    ?? throw new InvalidOperationException("Stringa di connessione 'Gestionale' mancante.");

builder.Services.AddDbContext<GestionaleDbContext>(options =>
    options.UseNpgsql(connectionString)
           .UseSnakeCaseNamingConvention()); // IdCategoria -> id_categoria

// Accesso con cookie: il browser lo manda da solo a ogni chiamata, JavaScript non lo può leggere
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(opzioni =>
    {
        opzioni.Cookie.Name = "gestionale_sessione";
        opzioni.Cookie.HttpOnly = true;
        opzioni.Cookie.SameSite = SameSiteMode.Strict;
        // In sviluppo si lavora in http; online il cookie viaggia solo in https
        opzioni.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        opzioni.ExpireTimeSpan = TimeSpan.FromDays(30); // resta collegato 30 giorni...
        opzioni.SlidingExpiration = true;              // ...che ripartono quando usa l'app

        // È un'API: niente redirect a una pagina di login, solo i codici 401 e 403
        opzioni.Events.OnRedirectToLogin = contesto =>
        {
            contesto.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        opzioni.Events.OnRedirectToAccessDenied = contesto =>
        {
            contesto.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });

// Chiavi che cifrano il cookie di accesso: salvate nel database, così la sessione resta valida
// anche quando il provider riavvia o aggiorna l'app (altrimenti si perderebbero a ogni riavvio)
builder.Services.AddDataProtection()
    .SetApplicationName("Gestionale")
    .PersistKeysToDbContext<GestionaleDbContext>();

// Con il login acceso tutte le API richiedono l'accesso, tranne quelle segnate con [AllowAnonymous]
builder.Services.AddAuthorization(opzioni =>
{
    if (accessoAttivo)
        opzioni.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
});

// Limite ai tentativi di accesso, contro chi prova le password a raffica
builder.Services.AddRateLimiter(opzioni =>
{
    opzioni.AddFixedWindowLimiter("accesso", limite =>
    {
        limite.PermitLimit = 5;
        limite.Window = TimeSpan.FromMinutes(1);
    });
    opzioni.OnRejected = async (contesto, annulla) =>
    {
        contesto.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await contesto.HttpContext.Response.WriteAsJsonAsync(
            new ProblemDetails { Status = 429, Detail = "Troppi tentativi: riprova tra un minuto." }, annulla);
    };
});

// Add services to the container.
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

var app = builder.Build();

// Primo avvio con il login acceso: crea l'utente con nome e password presi dalla configurazione
if (accessoAttivo)
    await PrimoUtente.CreaSeMancaAsync(app);

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.UseHttpsRedirection();

// Online l'API serve anche l'app: i file costruiti da Vite stanno in wwwroot (vedi Dockerfile).
// index.html non va in cache, così dopo un aggiornamento arriva subito quello nuovo;
// i file di /assets sì, perché hanno nel nome un codice che cambia a ogni versione.
var fileApp = new StaticFileOptions
{
    OnPrepareResponse = contesto =>
        contesto.Context.Response.Headers.CacheControl =
            contesto.Context.Request.Path.StartsWithSegments("/assets")
                ? "public, max-age=31536000, immutable"
                : "no-cache"
};
app.UseDefaultFiles();
app.UseStaticFiles(fileApp);

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();

// Indirizzi /api che non esistono: 404, non la pagina dell'app
app.MapFallback("/api/{**resto}", () => Results.NotFound());

// Ogni altro indirizzo (es. /furgoni/3) è una schermata dell'app: risponde index.html,
// anche senza accesso, perché è l'app stessa a mostrare la schermata di login
app.MapFallbackToFile("index.html", fileApp).AllowAnonymous();

app.Run();