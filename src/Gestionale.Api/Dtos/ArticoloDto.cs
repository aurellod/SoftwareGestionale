using System.ComponentModel.DataAnnotations;

namespace Gestionale.Api.Dtos;

// Cosa l'API restituisce: anche il nome della categoria, così l'app non deve chiederlo a parte
public record ArticoloDto(
    int IdArticolo,
    string NomeArticolo,
    int IdCategoria,
    string NomeCategoria,
    string UnitaMisura,
    string? CodiceArticolo,
    bool Attivo,
    DateTime DataCreazione,
    decimal QuantitaTotale);   // somma delle giacenze su tutte le ubicazioni, calcolata a ogni lettura

// Cosa l'API riceve per creare o modificare un articolo
public record ArticoloRequest(
    [Required(ErrorMessage = "Il nome dell'articolo è obbligatorio.")]
    [MaxLength(150, ErrorMessage = "Il nome può avere al massimo 150 caratteri.")]
    string NomeArticolo,

    // Se manca nel JSON vale 0, e Range lo rifiuta
    [Range(1, int.MaxValue, ErrorMessage = "La categoria è obbligatoria.")]
    int IdCategoria,

    [AllowedValues("pz", "m", "kg", "l", "conf", ErrorMessage = "Unità di misura non valida: usa pz, m, kg, l o conf.")]
    string UnitaMisura = "pz",

    [MaxLength(50, ErrorMessage = "Il codice può avere al massimo 50 caratteri.")]
    string? CodiceArticolo = null);
