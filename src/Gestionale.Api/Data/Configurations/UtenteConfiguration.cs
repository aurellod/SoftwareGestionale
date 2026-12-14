using Gestionale.Api.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Gestionale.Api.Data.Configurations;

public class UtenteConfiguration : IEntityTypeConfiguration<Utente>
{
    public void Configure(EntityTypeBuilder<Utente> builder)
    {
        builder.ToTable("utente");
        builder.HasKey(u => u.IdUtente);

        builder.Property(u => u.NomeUtente).HasMaxLength(50);
        builder.HasIndex(u => u.NomeUtente).IsUnique();

        builder.Property(u => u.PasswordHash).HasMaxLength(200);
    }
}
