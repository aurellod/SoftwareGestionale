using Gestionale.Api.Data;
using Gestionale.Api.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Servizi;
public static class PrimoUtente
{
    public static async Task CreaSeMancaAsync(WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<GestionaleDbContext>();

        if (await db.Utenti.AnyAsync())
            return;

        var nome = app.Configuration["PrimoUtente:Nome"]?.Trim();
        var password = app.Configuration["PrimoUtente:Password"];

        if (string.IsNullOrEmpty(nome) || string.IsNullOrEmpty(password))
        {
            app.Logger.LogWarning("Nessun utente: imposta PrimoUtente:Nome e PrimoUtente:Password e riavvia.");
            return;
        }

        if (password.Length < 8)
        {
            app.Logger.LogWarning("La password deve avere almeno 8 caratteri: utente non creato.");
            return;
        }

        var utente = new Utente { NomeUtente = nome };
        utente.PasswordHash = new PasswordHasher<Utente>().HashPassword(utente, password);
        db.Utenti.Add(utente);
        await db.SaveChangesAsync();

        app.Logger.LogInformation("Creato l'utente {Nome}.", nome);
    }
}