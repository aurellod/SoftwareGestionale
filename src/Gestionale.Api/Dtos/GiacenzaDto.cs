using System.ComponentModel.DataAnnotations;
using Gestionale.Api.Entities;

namespace Gestionale.Api.Dtos;

// Cosa l'API restituisce: la giacenza con i nomi di articolo e ubicazione
public record GiacenzaDto(
    int IdArticolo,
    string NomeArticolo,
    string UnitaMisura,
    int IdUbicazione,
    string NomeUbicazione,
    decimal Quantita,
    decimal SogliaMinima,
    StatoRiordino StatoRiordino,
    DateTime DataAggiornamento);

// Cosa l'API riceve per impostare la soglia (la quantità invece cambia solo con i movimenti)
public record SogliaRequest(
    [Range(0, 99999999.99, ErrorMessage = "La soglia deve essere un numero maggiore o uguale a 0.")]
    decimal SogliaMinima);
