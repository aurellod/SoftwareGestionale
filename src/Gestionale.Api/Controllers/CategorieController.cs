using Gestionale.Api.Data;
using Gestionale.Api.Dtos;
using Gestionale.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Controllers;

[ApiController]// validazione automatica dei DTO e risposte di errore standard
[Route("api/categorie")]// tutti gli indirizzi di questo controller iniziano così
public class CategorieController(GestionaleDbContext db) : ControllerBase
{
    // GET api/categorie -> elenco in ordine alfabetico, con il numero di articoli
    [HttpGet]
    public async Task<List<CategoriaDto>> Elenco()
    {
        return await db.Categorie
            .OrderBy(c => c.NomeCategoria)
            .Select(c => new CategoriaDto(c.IdCategoria, c.NomeCategoria, c.ArticoliCategoria.Count))
            .ToListAsync();
    }

    // GET api/categorie/5 -> una categoria, oppure 404 se non esiste
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CategoriaDto>> Dettaglio(int id)
    {
        var categoria = await db.Categorie
            .Where(c => c.IdCategoria == id)
            .Select(c => new CategoriaDto(c.IdCategoria, c.NomeCategoria, c.ArticoliCategoria.Count))
            .FirstOrDefaultAsync();

        if (categoria is null)
            return NotFound();

        return categoria;
    }

    // POST api/categorie -> crea una categoria, 409 se il nome esiste già
    [HttpPost]
    public async Task<ActionResult<CategoriaDto>> Crea(CategoriaRequest richiesta)
    {
        var nome = richiesta.NomeCategoria.Trim();

        if (await NomeGiaUsato(nome, idDaEscludere: null))
            return Problem($"Esiste già una categoria \"{nome}\".", statusCode: StatusCodes.Status409Conflict);

        var categoria = new Categoria { NomeCategoria = nome };
        db.Categorie.Add(categoria);
        await db.SaveChangesAsync();   // qui Postgres genera IdCategoria

        var dto = new CategoriaDto(categoria.IdCategoria, categoria.NomeCategoria, 0);
        return CreatedAtAction(nameof(Dettaglio), new { id = categoria.IdCategoria }, dto);
    }

    // PUT api/categorie/5 -> rinomina
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Rinomina(int id, CategoriaRequest richiesta)
    {
        var categoria = await db.Categorie.FindAsync(id);
        if (categoria is null)
            return NotFound();

        var nome = richiesta.NomeCategoria.Trim();
        if (await NomeGiaUsato(nome, idDaEscludere: id))
            return Problem($"Esiste già una categoria \"{nome}\".", statusCode: StatusCodes.Status409Conflict);

        categoria.NomeCategoria = nome;   // EF si accorge della modifica da solo
        await db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE api/categorie/5 -> cancella anche i suoi articoli, con giacenze e movimenti
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Elimina(int id)
    {
        if (!await db.Categorie.AnyAsync(c => c.IdCategoria == id))
            return NotFound();

        // Tutto o niente: se un passo fallisce, il database torna com'era
        await using var transazione = await db.Database.BeginTransactionAsync();

        // Query non ancora eseguita: dentro i Where diventa una sottoquery SQL (IN (SELECT ...))
        var idArticoli = db.Articoli.Where(a => a.IdCategoria == id).Select(a => a.IdArticolo);

        // Dal basso verso l'alto: movimenti e giacenze, poi articoli e categoria
        await db.Movimenti.Where(m => idArticoli.Contains(m.IdArticolo)).ExecuteDeleteAsync();
        await db.Giacenze.Where(g => idArticoli.Contains(g.IdArticolo)).ExecuteDeleteAsync();
        await db.Articoli.Where(a => a.IdCategoria == id).ExecuteDeleteAsync();
        await db.Categorie.Where(c => c.IdCategoria == id).ExecuteDeleteAsync();

        await transazione.CommitAsync();
        return NoContent();
    }

    // "Valvole" e "valvole" contano come lo stesso nome
    private Task<bool> NomeGiaUsato(string nome, int? idDaEscludere) =>
        db.Categorie.AnyAsync(c => c.NomeCategoria.ToLower() == nome.ToLower() && c.IdCategoria != idDaEscludere);
}