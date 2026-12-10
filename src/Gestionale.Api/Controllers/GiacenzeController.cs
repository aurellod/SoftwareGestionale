using System.Linq.Expressions;
using Gestionale.Api.Data;
using Gestionale.Api.Dtos;
using Gestionale.Api.Entities;
using Gestionale.Api.Servizi;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Controllers;

[ApiController]
[Route("api/giacenze")]
public class GiacenzeController(GestionaleDbContext db, ILogger<GiacenzeController> logger) : ControllerBase
{
    // La trasformazione Giacenza -> GiacenzaDto scritta una volta sola e riusata nelle query.
    // È un'Expression, non un metodo: così EF la traduce in SQL (con le JOIN per i nomi).
    private static readonly Expression<Func<Giacenza, GiacenzaDto>> InDto = g => new GiacenzaDto(
        g.IdArticolo, g.Articolo.NomeArticolo, g.Articolo.UnitaMisura,
        g.IdUbicazione, g.Ubicazione.NomeUbicazione,
        g.Quantita, g.SogliaMinima, g.StatoRiordino, g.DataAggiornamento);

    // GET api/giacenze?idUbicazione=1 -> cosa c'è su un furgone
    // GET api/giacenze?idArticolo=5   -> su quali furgoni si trova un articolo
    // Articoli e ubicazioni disattivati non compaiono (R6): restano visibili solo nello storico dei movimenti.
    [HttpGet]
    public async Task<List<GiacenzaDto>> Elenco(
        [FromQuery] int? idUbicazione = null,
        [FromQuery] int? idArticolo = null)
    {
        var query = db.Giacenze.Where(g => g.Articolo.Attivo && g.Ubicazione.Attivo);

        if (idUbicazione is not null)
            query = query.Where(g => g.IdUbicazione == idUbicazione);

        if (idArticolo is not null)
            query = query.Where(g => g.IdArticolo == idArticolo);

        return await query
            .OrderBy(g => g.Ubicazione.NomeUbicazione)
            .ThenBy(g => g.Articolo.NomeArticolo)
            .Select(InDto)
            .ToListAsync();
    }

    // GET api/giacenze/da-ordinare -> la lista "Da ordinare"
    // Con ?includiOrdinati=true mostra anche quelli già ordinati.
    // Articoli e ubicazioni disattivati non compaiono: non ha senso riordinarli.
    [HttpGet("da-ordinare")]
    public async Task<List<GiacenzaDto>> DaOrdinare([FromQuery] bool includiOrdinati = false)
    {
        var query = db.Giacenze.Where(g => g.Articolo.Attivo && g.Ubicazione.Attivo);

        query = includiOrdinati
            ? query.Where(g => g.StatoRiordino == StatoRiordino.DaOrdinare || g.StatoRiordino == StatoRiordino.Ordinato)
            : query.Where(g => g.StatoRiordino == StatoRiordino.DaOrdinare);

        return await query
            .OrderBy(g => g.Ubicazione.NomeUbicazione)
            .ThenBy(g => g.Articolo.NomeArticolo)
            .Select(InDto)
            .ToListAsync();
    }

    // PUT api/giacenze/5/1/soglia -> imposta la soglia dell'articolo 5 sull'ubicazione 1
    // Se la giacenza non esiste ancora, la crea con quantità 0.
    [HttpPut("{idArticolo:int}/{idUbicazione:int}/soglia")]
    public async Task<ActionResult<GiacenzaDto>> ImpostaSoglia(int idArticolo, int idUbicazione, SogliaRequest richiesta)
    {
        var articolo = await db.Articoli.FindAsync(idArticolo);
        if (articolo is null || !articolo.Attivo)
            return Problem("L'articolo non esiste o è disattivato.", statusCode: StatusCodes.Status400BadRequest);

        var ubicazione = await db.Ubicazioni.FindAsync(idUbicazione);
        if (ubicazione is null || !ubicazione.Attivo)
            return Problem("L'ubicazione non esiste o è disattivata.", statusCode: StatusCodes.Status400BadRequest);

        // Con la chiave composta FindAsync vuole i valori nello stesso ordine della chiave
        var giacenza = await db.Giacenze.FindAsync(idArticolo, idUbicazione);
        if (giacenza is null)
        {
            giacenza = new Giacenza { IdArticolo = idArticolo, IdUbicazione = idUbicazione, Quantita = 0 };
            db.Giacenze.Add(giacenza);
        }

        giacenza.SogliaMinima = richiesta.SogliaMinima;
        giacenza.DataAggiornamento = DateTime.UtcNow;

        // R4: con la nuova soglia lo stato può cambiare
        if (RegoleRiordino.AggiornaStato(giacenza))
            logger.LogInformation("Da ordinare: {Articolo} su {Ubicazione}", articolo.NomeArticolo, ubicazione.NomeUbicazione);

        await db.SaveChangesAsync();

        return new GiacenzaDto(
            giacenza.IdArticolo, articolo.NomeArticolo, articolo.UnitaMisura,
            giacenza.IdUbicazione, ubicazione.NomeUbicazione,
            giacenza.Quantita, giacenza.SogliaMinima, giacenza.StatoRiordino, giacenza.DataAggiornamento);
    }

    // POST api/giacenze/5/1/ordinato -> il titolare ha ordinato l'articolo: niente più avvisi
    [HttpPost("{idArticolo:int}/{idUbicazione:int}/ordinato")]
    public async Task<IActionResult> SegnaOrdinato(int idArticolo, int idUbicazione)
    {
        var giacenza = await db.Giacenze.FindAsync(idArticolo, idUbicazione);
        if (giacenza is null)
            return NotFound();

        if (giacenza.StatoRiordino != StatoRiordino.DaOrdinare)
            return Problem("L'articolo non è da ordinare.", statusCode: StatusCodes.Status409Conflict);

        giacenza.StatoRiordino = StatoRiordino.Ordinato;
        giacenza.DataAggiornamento = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return NoContent();
    }
}