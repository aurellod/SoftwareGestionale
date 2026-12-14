using System.ComponentModel.DataAnnotations;

namespace Gestionale.Api.Dtos;

// Chi è collegato. AccessoAttivo false: login spento, l'app non mostra né accesso né Esci
public record UtenteDto(string NomeUtente, bool AccessoAttivo);

// Cosa l'app manda per entrare
public record AccessoRequest(
    [Required(ErrorMessage = "Il nome utente è obbligatorio.")]
    string NomeUtente,
    [Required(ErrorMessage = "La password è obbligatoria.")]
    string Password);
