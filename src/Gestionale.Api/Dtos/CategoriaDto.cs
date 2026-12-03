using System.ComponentModel.DataAnnotations;

namespace Gestionale.Api.Dtos;

// Cosa l'API restituisce: non l'entità intera, solo i dati che servono all'app
public record CategoriaDto(int IdCategoria, string NomeCategoria, int NumeroArticoli);

// Cosa l'API riceve per creare o rinominare una categoria
public record CategoriaRequest(
    [Required(ErrorMessage = "Il nome della categoria è obbligatorio.")]
    [MaxLength(100, ErrorMessage = "Il nome può avere al massimo 100 caratteri.")]
    string NomeCategoria);
