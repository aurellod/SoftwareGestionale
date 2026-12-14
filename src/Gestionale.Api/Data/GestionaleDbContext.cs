using Gestionale.Api.Entities;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Gestionale.Api.Data;

// IDataProtectionKeyContext: qui si salvano anche le chiavi del cookie di accesso (Program.cs)
public class GestionaleDbContext(DbContextOptions<GestionaleDbContext> options)
    : DbContext(options), IDataProtectionKeyContext
{
    // Una DbSet per tabella: da qui partono le query (es. db.Articoli.Where(...))
    public DbSet<Categoria> Categorie => Set<Categoria>();
    public DbSet<Articolo> Articoli => Set<Articolo>();
    public DbSet<Ubicazione> Ubicazioni => Set<Ubicazione>();
    public DbSet<Giacenza> Giacenze => Set<Giacenza>();
    public DbSet<Movimento> Movimenti => Set<Movimento>();
    public DbSet<Utente> Utenti => Set<Utente>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Applica tutte le classi IEntityTypeConfiguration della cartella Data/Configurations
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(GestionaleDbContext).Assembly);
    }
}
