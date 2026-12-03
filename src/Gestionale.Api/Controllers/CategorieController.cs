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

    // DELETE api/categorie/5 -> solo se la categoria non contiene articoli
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Elimina(int id)
    {
        var categoria = await db.Categorie.FindAsync(id);
        if (categoria is null)
            return NotFound();

        if (await db.Articoli.AnyAsync(a => a.IdCategoria == id))
            return Problem("La categoria contiene degli articoli: spostali in un'altra categoria prima di eliminarla.",
                statusCode: StatusCodes.Status409Conflict);

        db.Categorie.Remove(categoria);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // "Valvole" e "valvole" contano come lo stesso nome
    private Task<bool> NomeGiaUsato(string nome, int? idDaEscludere) =>
        db.Categorie.AnyAsync(c => c.NomeCategoria.ToLower() == nome.ToLower() && c.IdCategoria != idDaEscludere);
}