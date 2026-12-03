using System.Linq.Expressions;
using Gestionale.Api.Data;
using Gestionale.Api.Dtos;
using Gestionale.Api.Entities;
using Gestionale.Api.Servizi;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Controllers;

// Lo storico non si modifica e non si cancella: un errore si sistema con una Correzione.
// Per questo ci sono solo letture e la registrazione, niente PUT e niente DELETE.
[ApiController]
[Route("api/movimenti")]
public class MovimentiController(GestionaleDbContext db, ILogger<MovimentiController> logger) : ControllerBase
{
    private static readonly Expression<Func<Movimento, MovimentoDto>> InDto = m => new MovimentoDto(
        m.IdMovimento, m.TipoMovimento,
        m.IdArticolo, m.Articolo.NomeArticolo, m.Articolo.UnitaMisura,
        m.Quantita,
        m.IdUbicazioneOrigine, m.UbicazioneOrigine == null ? null : m.UbicazioneOrigine.NomeUbicazione,
        m.IdUbicazioneDestinazione, m.UbicazioneDestinazione == null ? null : m.UbicazioneDestinazione.NomeUbicazione,
        m.DataMovimento, m.Note);

    // GET api/movimenti -> storico dal più recente, al massimo 200 righe
    // Filtri facoltativi: ?idArticolo=5&idUbicazione=1&dal=2026-12-01&al=2026-12-31
    [HttpGet]
    public async Task<List<MovimentoDto>> Elenco(
        [FromQuery] int? idArticolo = null,
        [FromQuery] int? idUbicazione = null,
        [FromQuery] DateOnly? dal = null,
        [FromQuery] DateOnly? al = null)
    {
        var query = db.Movimenti.AsQueryable();

        if (idArticolo is not null)
            query = query.Where(m => m.IdArticolo == idArticolo);

        // Il furgone può essere l'origine o la destinazione del movimento
        if (idUbicazione is not null)
            query = query.Where(m => m.IdUbicazioneOrigine == idUbicazione || m.IdUbicazioneDestinazione == idUbicazione);

        // Le date si confrontano in UTC: Npgsql rifiuta date senza fuso per le colonne timestamptz
        if (dal is not null)
        {
            var inizio = dal.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(m => m.DataMovimento >= inizio);
        }

        if (al is not null)
        {
            var fine = al.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc); // tutto il giorno "al"
            query = query.Where(m => m.DataMovimento < fine);
        }

        return await query
            .OrderByDescending(m => m.DataMovimento)
            .ThenByDescending(m => m.IdMovimento)
            .Take(200)
            .Select(InDto)
            .ToListAsync();
    }

    // GET api/movimenti/12
    [HttpGet("{id:long}")]
    public async Task<ActionResult<MovimentoDto>> Dettaglio(long id)
    {
        var movimento = await db.Movimenti
            .Where(m => m.IdMovimento == id)
            .Select(InDto)
            .FirstOrDefaultAsync();

        if (movimento is null)
            return NotFound();

        return movimento;
    }

    // POST api/movimenti -> registra il movimento e aggiorna le giacenze
    [HttpPost]
    public async Task<ActionResult<MovimentoDto>> Registra(MovimentoRequest richiesta)
    {
        var tipo = richiesta.TipoMovimento!.Value;          // non è null: lo garantisce [Required]
        var quantita = Math.Round(richiesta.Quantita, 2);  // il database tiene 2 decimali
        var idOrigine = richiesta.IdUbicazioneOrigine;
        var idDestinazione = richiesta.IdUbicazioneDestinazione;

        // 1. R5: la combinazione tipo / origine / destinazione deve essere giusta
        var erroreDirezione = ControllaDirezione(tipo, idOrigine, idDestinazione);
        if (erroreDirezione is not null)
            return Problem(erroreDirezione, statusCode: StatusCodes.Status400BadRequest);

        // 2. Articolo e ubicazioni devono esistere ed essere attivi (R6)
        var articolo = await db.Articoli.FindAsync(richiesta.IdArticolo);
        if (articolo is null || !articolo.Attivo)
            return Problem("L'articolo non esiste o è disattivato.", statusCode: StatusCodes.Status400BadRequest);

        Ubicazione? origine = null;
        if (idOrigine is not null)
        {
            origine = await db.Ubicazioni.FindAsync(idOrigine.Value);
            if (origine is null || !origine.Attivo)
                return Problem("L'ubicazione di origine non esiste o è disattivata.", statusCode: StatusCodes.Status400BadRequest);
        }

        Ubicazione? destinazione = null;
        if (idDestinazione is not null)
        {
            destinazione = await db.Ubicazioni.FindAsync(idDestinazione.Value);
            if (destinazione is null || !destinazione.Attivo)
                return Problem("L'ubicazione di destinazione non esiste o è disattivata.", statusCode: StatusCodes.Status400BadRequest);
        }

        var giacenzeToccate = new List<Giacenza>();

        // 3-5. Origine: la quantità deve bastare (R2), poi si toglie
        if (origine is not null)
        {
            var giacenzaOrigine = await db.Giacenze.FindAsync(articolo.IdArticolo, origine.IdUbicazione);
            var disponibile = giacenzaOrigine?.Quantita ?? 0;

            if (disponibile < quantita)
                return Problem(
                    $"Su {origine.NomeUbicazione} ci sono solo {disponibile:0.##} {articolo.UnitaMisura} di {articolo.NomeArticolo}.",
                    statusCode: StatusCodes.Status409Conflict);

            // Qui la giacenza esiste per forza: se non esistesse, il disponibile sarebbe 0 e saremmo già usciti
            giacenzaOrigine!.Quantita -= quantita;
            giacenzaOrigine.DataAggiornamento = DateTime.UtcNow;
            giacenzeToccate.Add(giacenzaOrigine);
        }

        // 3-5. Destinazione: se la giacenza non c'è ancora, si crea con quantità 0 e soglia 0
        if (destinazione is not null)
        {
            var giacenzaDestinazione = await db.Giacenze.FindAsync(articolo.IdArticolo, destinazione.IdUbicazione);
            if (giacenzaDestinazione is null)
            {
                giacenzaDestinazione = new Giacenza { IdArticolo = articolo.IdArticolo, IdUbicazione = destinazione.IdUbicazione };
                db.Giacenze.Add(giacenzaDestinazione);
            }

            giacenzaDestinazione.Quantita += quantita;
            giacenzaDestinazione.DataAggiornamento = DateTime.UtcNow;
            giacenzeToccate.Add(giacenzaDestinazione);
        }

        // 6. R4: ricalcola lo stato di ogni giacenza toccata
        foreach (var giacenza in giacenzeToccate)
        {
            if (RegoleRiordino.AggiornaStato(giacenza))
                logger.LogInformation("Da ordinare: articolo {IdArticolo} su ubicazione {IdUbicazione}",
                    giacenza.IdArticolo, giacenza.IdUbicazione);   // la notifica vera arriva al passo 5
        }

        var movimento = new Movimento
        {
            TipoMovimento = tipo,
            IdArticolo = articolo.IdArticolo,
            Quantita = quantita,
            IdUbicazioneOrigine = idOrigine,
            IdUbicazioneDestinazione = idDestinazione,
            Note = string.IsNullOrWhiteSpace(richiesta.Note) ? null : richiesta.Note.Trim()
        };
        db.Movimenti.Add(movimento);

        // 7. Un solo SaveChanges: movimento e giacenze si salvano insieme, in un'unica
        //    transazione. Se qualcosa va storto non si salva niente (R1).
        await db.SaveChangesAsync();

        // 8. Risposta con i nomi già caricati sopra
        var dto = new MovimentoDto(
            movimento.IdMovimento, movimento.TipoMovimento,
            articolo.IdArticolo, articolo.NomeArticolo, articolo.UnitaMisura,
            movimento.Quantita,
            idOrigine, origine?.NomeUbicazione,
            idDestinazione, destinazione?.NomeUbicazione,
            movimento.DataMovimento, movimento.Note);

        return CreatedAtAction(nameof(Dettaglio), new { id = movimento.IdMovimento }, dto);
    }

    // R5: restituisce il messaggio d'errore, oppure null se la combinazione va bene
    private static string? ControllaDirezione(TipoMovimento tipo, int? origine, int? destinazione) => tipo switch
    {
        TipoMovimento.Carico when origine is not null || destinazione is null =>
            "Un carico ha solo la destinazione: indica dove arriva il materiale.",
        TipoMovimento.Uso when origine is null || destinazione is not null =>
            "Un uso ha solo l'origine: indica da quale ubicazione è stato preso il materiale.",
        TipoMovimento.Trasferimento when origine is null || destinazione is null =>
            "Un trasferimento ha sia l'origine sia la destinazione.",
        TipoMovimento.Trasferimento when origine == destinazione =>
            "Origine e destinazione devono essere diverse.",
        TipoMovimento.Correzione when (origine is null) == (destinazione is null) =>
            "Una correzione ha l'origine se la quantità diminuisce, la destinazione se aumenta: indicane una sola.",
        _ => null
    };
}