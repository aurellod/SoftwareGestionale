using Gestionale.Api.Data;
using Gestionale.Api.Dtos;
using Gestionale.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Controllers;

[ApiController] // validazione automatica dei DTO e risposte di errore standard
[Route("api/articoli")]
public class ArticoliController(GestionaleDbContext db) : ControllerBase
{
    // GET api/articoli -> solo gli attivi, in ordine di nome
    // Filtri facoltativi e combinabili: ?idCategoria=2&cerca=valv&includiDisattivati=true
    [HttpGet]
    public async Task<List<ArticoloDto>> Elenco(
        [FromQuery] int? idCategoria = null,
        [FromQuery] string? cerca = null,
        [FromQuery] bool includiDisattivati = false)
    {
        var query = db.Articoli.AsQueryable();

        // Ogni filtro si aggiunge solo se è stato indicato
        if (!includiDisattivati)
            query = query.Where(a => a.Attivo);

        if (idCategoria is not null)
            query = query.Where(a => a.IdCategoria == idCategoria);

        if (!string.IsNullOrWhiteSpace(cerca))
        {
            // ILIKE di PostgreSQL: cerca il testo ovunque, ignorando maiuscole e minuscole
            var testo = $"%{cerca.Trim()}%";
            query = query.Where(a => EF.Functions.ILike(a.NomeArticolo, testo)
                                  || (a.CodiceArticolo != null && EF.Functions.ILike(a.CodiceArticolo, testo)));
        }

        return await query
            .OrderBy(a => a.NomeArticolo)
            .Select(a => new ArticoloDto(
                a.IdArticolo, a.NomeArticolo, a.IdCategoria,
                a.Categoria.NomeCategoria,          // EF fa la JOIN con categoria da solo
                a.UnitaMisura, a.CodiceArticolo, a.Attivo, a.DataCreazione,
                a.GiacenzeArticolo.Sum(g => g.Quantita)))   // totale calcolato da Postgres
            .ToListAsync();
    }

    // GET api/articoli/5 -> funziona anche se l'articolo è disattivato
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ArticoloDto>> Dettaglio(int id)
    {
        var articolo = await db.Articoli
            .Where(a => a.IdArticolo == id)
            .Select(a => new ArticoloDto(
                a.IdArticolo, a.NomeArticolo, a.IdCategoria, a.Categoria.NomeCategoria,
                a.UnitaMisura, a.CodiceArticolo, a.Attivo, a.DataCreazione,
                a.GiacenzeArticolo.Sum(g => g.Quantita)))
            .FirstOrDefaultAsync();

        if (articolo is null)
            return NotFound();

        return articolo;
    }

    // POST api/articoli -> crea; la categoria deve esistere
    [HttpPost]
    public async Task<ActionResult<ArticoloDto>> Crea(ArticoloRequest richiesta)
    {
        // FindAsync invece di AnyAsync: ci serve anche il nome della categoria per la risposta
        var categoria = await db.Categorie.FindAsync(richiesta.IdCategoria);
        if (categoria is null)
            return Problem("La categoria indicata non esiste.", statusCode: StatusCodes.Status400BadRequest);

        var articolo = new Articolo
        {
            NomeArticolo = richiesta.NomeArticolo.Trim(),
            IdCategoria = richiesta.IdCategoria,
            UnitaMisura = richiesta.UnitaMisura,
            CodiceArticolo = PulisciCodice(richiesta.CodiceArticolo)
        };
        db.Articoli.Add(articolo);
        await db.SaveChangesAsync();   // qui Postgres genera IdArticolo

        var dto = new ArticoloDto(
            articolo.IdArticolo, articolo.NomeArticolo, articolo.IdCategoria, categoria.NomeCategoria,
            articolo.UnitaMisura, articolo.CodiceArticolo, articolo.Attivo, articolo.DataCreazione,
            0);   // appena creato: ancora nessuna giacenza

        return CreatedAtAction(nameof(Dettaglio), new { id = articolo.IdArticolo }, dto);
    }

    // PUT api/articoli/5 -> modifica tutti i campi tranne Attivo
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Modifica(int id, ArticoloRequest richiesta)
    {
        var articolo = await db.Articoli.FindAsync(id);
        if (articolo is null)
            return NotFound();

        if (!await db.Categorie.AnyAsync(c => c.IdCategoria == richiesta.IdCategoria))
            return Problem("La categoria indicata non esiste.", statusCode: StatusCodes.Status400BadRequest);

        articolo.NomeArticolo = richiesta.NomeArticolo.Trim();
        articolo.IdCategoria = richiesta.IdCategoria;
        articolo.UnitaMisura = richiesta.UnitaMisura;
        articolo.CodiceArticolo = PulisciCodice(richiesta.CodiceArticolo);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // POST api/articoli/5/disattiva -> sparisce dagli elenchi, resta nello storico (R6)
    [HttpPost("{id:int}/disattiva")]
    public Task<IActionResult> Disattiva(int id) => ImpostaAttivo(id, false);

    // POST api/articoli/5/riattiva
    [HttpPost("{id:int}/riattiva")]
    public Task<IActionResult> Riattiva(int id) => ImpostaAttivo(id, true);

    // DELETE api/articoli/5 -> elimina l'articolo con giacenze e movimenti (CR 11/12, senza vincoli)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Elimina(int id)
    {
        if (!await db.Articoli.AnyAsync(a => a.IdArticolo == id))
            return NotFound();

        // Regola R6 sospesa dalla CR: si decide dopo la prova di Emanuele
        // var haStorico =
        //     await db.Giacenze.AnyAsync(g => g.IdArticolo == id) ||
        //     await db.Movimenti.AnyAsync(m => m.IdArticolo == id);
        //
        // if (haStorico)
        //     return Problem("L'articolo ha uno storico: usa Disattiva.", statusCode: StatusCodes.Status409Conflict);

        // Tutto o niente: se un passo fallisce, il database torna com'era
        await using var transazione = await db.Database.BeginTransactionAsync();

        // Prima i figli, poi l'articolo (le chiavi esterne sono Restrict)
        await db.Movimenti.Where(m => m.IdArticolo == id).ExecuteDeleteAsync();
        await db.Giacenze.Where(g => g.IdArticolo == id).ExecuteDeleteAsync();
        await db.Articoli.Where(a => a.IdArticolo == id).ExecuteDeleteAsync();

        await transazione.CommitAsync();
        return NoContent();
    }

    // Usato da Disattiva e Riattiva: cambia solo il campo Attivo
    private async Task<IActionResult> ImpostaAttivo(int id, bool attivo)
    {
        var articolo = await db.Articoli.FindAsync(id);
        if (articolo is null)
            return NotFound();

        articolo.Attivo = attivo;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // " VS-12 " -> "VS-12"; vuoto -> null
    private static string? PulisciCodice(string? codice) =>
        string.IsNullOrWhiteSpace(codice) ? null : codice.Trim();
}
