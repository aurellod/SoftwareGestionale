using Gestionale.Api.Entities;

namespace Gestionale.Api.Servizi;

// Regola R4: usata sia quando cambia la soglia sia quando un movimento cambia la quantità
public static class RegoleRiordino
{
    // Aggiorna lo stato della giacenza. Restituisce true quando è appena diventata
    // DaOrdinare: è il momento di mandare la notifica (passo 5 del piano).
    public static bool AggiornaStato(Giacenza giacenza)
    {
        if (giacenza.Quantita > giacenza.SogliaMinima)
        {
            giacenza.StatoRiordino = StatoRiordino.Ok;
            return false;
        }

        if (giacenza.StatoRiordino == StatoRiordino.Ok)
        {
            giacenza.StatoRiordino = StatoRiordino.DaOrdinare;
            return true;
        }

        return false; // già DaOrdinare o Ordinato: nessuna nuova notifica
    }
}
