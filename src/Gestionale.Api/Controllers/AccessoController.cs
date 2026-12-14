using System.Security.Claims;
using Gestionale.Api.Data;
using Gestionale.Api.Dtos;
using Gestionale.Api.Entities;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Controllers;

[ApiController]
[Route("api/accesso")]
public class AccessoController(GestionaleDbContext db, IConfiguration configurazione) : ControllerBase
{
    private static readonly PasswordHasher<Utente> Hasher = new();

    // POST api/accesso/entra -> controlla nome e password e crea il cookie di sessione
    [HttpPost("entra")]
    [AllowAnonymous]
    [EnableRateLimiting("accesso")] // al massimo 5 tentativi al minuto (Program.cs)
    public async Task<ActionResult<UtenteDto>> Entra(AccessoRequest richiesta)
    {
        // gestione di maiuscole-minuscole
        var nome = richiesta.NomeUtente.Trim().ToLower();
        var utente = await db.Utenti.FirstOrDefaultAsync(u => u.NomeUtente.ToLower() == nome);

        var esito = utente is null
            ? PasswordVerificationResult.Failed
            : Hasher.VerifyHashedPassword(utente, utente.PasswordHash, richiesta.Password);

        // Stesso messaggio per nome e password sbagliati: non si rivela quale dei due
        if (utente is null || esito == PasswordVerificationResult.Failed)
            return Problem("Nome utente o password non corretti.", statusCode: StatusCodes.Status401Unauthorized);

        if (esito == PasswordVerificationResult.SuccessRehashNeeded)
        {
            utente.PasswordHash = Hasher.HashPassword(utente, richiesta.Password);
            await db.SaveChangesAsync();
        }

        var identita = new ClaimsIdentity(
            new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, utente.IdUtente.ToString()),
                new(ClaimTypes.Name, utente.NomeUtente),
            },
            CookieAuthenticationDefaults.AuthenticationScheme);

        // IsPersistent: il cookie resta anche chiudendo il browser (scadenza in Program.cs)
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identita),
            new AuthenticationProperties { IsPersistent = true });

        return new UtenteDto(utente.NomeUtente, AccessoAttivo: true);
    }

    // POST api/accesso/esci -> cancella il cookie di sessione
    [HttpPost("esci")]
    [AllowAnonymous]
    public async Task<IActionResult> Esci()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    // GET api/accesso/io -> chi è collegato. L'app lo chiede all'apertura.
    // Login spento (sviluppo): risponde sempre, con il nome della configurazione.
    // Login acceso: 401 se nessuno è collegato.
    [HttpGet("io")]
    [AllowAnonymous]
    public ActionResult<UtenteDto> Io()
    {
        if (!configurazione.GetValue("Accesso:Attivo", true))
            return new UtenteDto(configurazione["Accesso:NomeUtente"] ?? string.Empty, AccessoAttivo: false);

        if (User.Identity?.IsAuthenticated != true)
            return Unauthorized();

        return new UtenteDto(User.Identity?.Name ?? string.Empty, AccessoAttivo: true);
    }
}