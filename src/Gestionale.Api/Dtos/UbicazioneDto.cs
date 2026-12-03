using System.ComponentModel.DataAnnotations;
using Gestionale.Api.Entities;

namespace Gestionale.Api.Dtos;

// Cosa l'API restituisce
public record UbicazioneDto(int IdUbicazione, string NomeUbicazione, TipoUbicazione TipoUbicazione, string? Targa, bool Attivo);

// Cosa l'API riceve per creare o modificare un'ubicazione
public record UbicazioneRequest(
    [Required(ErrorMessage = "Il nome dell'ubicazione è obbligatorio.")]
    [MaxLength(50, ErrorMessage = "Il nome può avere al massimo 50 caratteri.")]
    string NomeUbicazione,

    // Se nel JSON manca, vale Furgone. EnumDataType rifiuta valori inesistenti (es. 7)
    [EnumDataType(typeof(TipoUbicazione), ErrorMessage = "Tipo di ubicazione non valido.")]
    TipoUbicazione TipoUbicazione = TipoUbicazione.Furgone,

    [MaxLength(10, ErrorMessage = "La targa può avere al massimo 10 caratteri.")]
    string? Targa = null);
