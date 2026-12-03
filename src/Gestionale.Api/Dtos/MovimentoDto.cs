using System.ComponentModel.DataAnnotations;
using Gestionale.Api.Entities;

namespace Gestionale.Api.Dtos;

// Cosa l'API restituisce: il movimento con i nomi di articolo e ubicazioni
public record MovimentoDto(
    long IdMovimento,
    TipoMovimento TipoMovimento,
    int IdArticolo,
    string NomeArticolo,
    string UnitaMisura,
    decimal Quantita,
    int? IdUbicazioneOrigine,
    string? NomeUbicazioneOrigine,
    int? IdUbicazioneDestinazione,
    string? NomeUbicazioneDestinazione,
    DateTime DataMovimento,
    string? Note);

// Cosa l'API riceve per registrare un movimento
public record MovimentoRequest(
    // Nullable + Required: se il tipo manca nel JSON si ottiene un 400,
    // invece di ricevere in silenzio il primo valore dell'enum (Carico)
    [Required(ErrorMessage = "Il tipo di movimento è obbligatorio.")]
    [EnumDataType(typeof(TipoMovimento), ErrorMessage = "Tipo di movimento non valido.")]
    TipoMovimento? TipoMovimento,

    [Range(1, int.MaxValue, ErrorMessage = "L'articolo è obbligatorio.")]
    int IdArticolo,

    [Range(0.01, 99999999.99, ErrorMessage = "La quantità deve essere maggiore di 0.")]
    decimal Quantita,

    int? IdUbicazioneOrigine = null,
    int? IdUbicazioneDestinazione = null,

    [MaxLength(500, ErrorMessage = "Le note possono avere al massimo 500 caratteri.")]
    string? Note = null);
