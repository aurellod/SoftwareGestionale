using Gestionale.Api.Data;
using Gestionale.Api.Servizi;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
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
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();
app.Run();