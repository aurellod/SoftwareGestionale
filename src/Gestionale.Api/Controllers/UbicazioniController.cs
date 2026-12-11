using Gestionale.Api.Data;
using Gestionale.Api.Dtos;
using Gestionale.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Controllers;

[ApiController] // validazione automatica dei DTO e risposte di errore standard
[Route("api/ubicazioni")]
public class UbicazioniController(GestionaleDbContext db) : ControllerBase
{
    // GET api/ubicazioni -> solo le attive
    // GET api/ubicazioni?includiDisattivate=true -> anche le disattivate
    [HttpGet]
    public async Task<List<UbicazioneDto>> Elenco([FromQuery] bool includiDisattivate = false)
    {
        var query = db.Ubicazioni.AsQueryable();

        if (!includiDisattivate)
            query = query.Where(u => u.Attivo);   // il filtro si aggiunge solo quando serve

        return await query
            .OrderBy(u => u.NomeUbicazione)
            .Select(u => new UbicazioneDto(u.IdUbicazione, u.NomeUbicazione, u.TipoUbicazione, u.Targa, u.Attivo))
            .ToListAsync();
    }

    // GET api/ubicazioni/1 -> funziona anche se l'ubicazione è disattivata
    [HttpGet("{id:int}")]
    public async Task<ActionResult<UbicazioneDto>> Dettaglio(int id)
    {
        var ubicazione = await db.Ubicazioni
            .Where(u => u.IdUbicazione == id)
            .Select(u => new UbicazioneDto(u.IdUbicazione, u.NomeUbicazione, u.TipoUbicazione, u.Targa, u.Attivo))
            .FirstOrDefaultAsync();

        if (ubicazione is null)
            return NotFound();

        return ubicazione;
    }

    // POST api/ubicazioni -> crea; il nome deve essere unico
    [HttpPost]
    public async Task<ActionResult<UbicazioneDto>> Crea(UbicazioneRequest richiesta)
    {
        var nome = richiesta.NomeUbicazione.Trim();

        if (await NomeGiaUsato(nome, idDaEscludere: null))
            return Problem($"Esiste già un'ubicazione \"{nome}\".", statusCode: StatusCodes.Status409Conflict);

        var ubicazione = new Ubicazione
        {
            NomeUbicazione = nome,
            TipoUbicazione = richiesta.TipoUbicazione,
            Targa = PulisciTarga(richiesta.Targa)
        };
        db.Ubicazioni.Add(ubicazione);
        await db.SaveChangesAsync();   // qui Postgres genera IdUbicazione

        return CreatedAtAction(nameof(Dettaglio), new { id = ubicazione.IdUbicazione }, ConvertiInDto(ubicazione));
    }

    // PUT api/ubicazioni/1 -> modifica nome, tipo e targa
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Modifica(int id, UbicazioneRequest richiesta)
    {
        var ubicazione = await db.Ubicazioni.FindAsync(id);
        if (ubicazione is null)
            return NotFound();

        var nome = richiesta.NomeUbicazione.Trim();
        if (await NomeGiaUsato(nome, idDaEscludere: id))
            return Problem($"Esiste già un'ubicazione \"{nome}\".", statusCode: StatusCodes.Status409Conflict);

        ubicazione.NomeUbicazione = nome;
        ubicazione.TipoUbicazione = richiesta.TipoUbicazione;
        ubicazione.Targa = PulisciTarga(richiesta.Targa);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // POST api/ubicazioni/1/disattiva -> sparisce dagli elenchi, resta nello storico (R6)
    [HttpPost("{id:int}/disattiva")]
    public Task<IActionResult> Disattiva(int id) => ImpostaAttivo(id, false);

    // POST api/ubicazioni/1/riattiva
    [HttpPost("{id:int}/riattiva")]
    public Task<IActionResult> Riattiva(int id) => ImpostaAttivo(id, true);

    // DELETE api/ubicazioni/1 -> elimina l'ubicazione con giacenze e movimenti (CR 11/12, senza vincoli)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Elimina(int id)
    {
        var ubicazione = await db.Ubicazioni.FindAsync(id);
        if (ubicazione is null)
            return NotFound();

        // Regola R6 sospesa dalla CR: si decide dopo la prova di Emanuele
        // if (ubicazione.Attivo)
        //     return Problem("Prima disattiva il furgone, poi potrai eliminarlo.", statusCode: StatusCodes.Status409Conflict);

        // Tutto o niente: se un passo fallisce, il database torna com'era
        await using var transazione = await db.Database.BeginTransactionAsync();

        // Prima i figli, poi l'ubicazione (le chiavi esterne sono Restrict)
        await db.Movimenti
            .Where(m => m.IdUbicazioneOrigine == id || m.IdUbicazioneDestinazione == id)
            .ExecuteDeleteAsync();
        await db.Giacenze.Where(g => g.IdUbicazione == id).ExecuteDeleteAsync();
        await db.Ubicazioni.Where(u => u.IdUbicazione == id).ExecuteDeleteAsync();

        await transazione.CommitAsync();
        return NoContent();
    }

    // Usato da Disattiva e Riattiva: cambia solo il campo Attivo
    private async Task<IActionResult> ImpostaAttivo(int id, bool attivo)
    {
        var ubicazione = await db.Ubicazioni.FindAsync(id);
        if (ubicazione is null)
            return NotFound();

        ubicazione.Attivo = attivo;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // "Furgone 1" e "furgone 1" contano come lo stesso nome
    private Task<bool> NomeGiaUsato(string nome, int? idDaEscludere) =>
        db.Ubicazioni.AnyAsync(u => u.NomeUbicazione.ToLower() == nome.ToLower()
                                 && u.IdUbicazione != idDaEscludere);

    // " ab123cd " -> "AB123CD"; vuota -> null
    private static string? PulisciTarga(string? targa) =>
        string.IsNullOrWhiteSpace(targa) ? null : targa.Trim().ToUpper();

    private static UbicazioneDto ConvertiInDto(Ubicazione u) =>
        new(u.IdUbicazione, u.NomeUbicazione, u.TipoUbicazione, u.Targa, u.Attivo);
}
