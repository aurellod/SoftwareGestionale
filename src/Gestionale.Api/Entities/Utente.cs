namespace Gestionale.Api.Entities;
public class Utente
{
    public int IdUtente { get; set; }
    public string NomeUtente { get; set; } = string.Empty;    // per entrare e per il saluto
    public string PasswordHash { get; set; } = string.Empty;  // mai la password in chiaro
}
