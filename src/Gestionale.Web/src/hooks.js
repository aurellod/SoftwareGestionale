import { useEffect, useState } from 'react'
import { getJson } from './api.js'

// Hook personalizzato: carica dati dall'API e tiene caricamento ed errore.
// È lo stesso schema scritto a mano in Furgoni.jsx, raccolto in un posto solo.
// - url: l'indirizzo da leggere. Se è null non carica niente (utile quando manca un dato).
// - Quando url cambia, ricarica da solo.
// - ricarica(): rilegge gli stessi dati, per esempio dopo una modifica (intanto mostra quelli vecchi).
// - setDati(): cambia i dati in memoria senza richiamare l'API.
export function useDati(url) {
  const [versione, setVersione] = useState(0)

  // L'ultima risposta arrivata, insieme all'url e alla versione a cui appartiene.
  // Così "sta caricando" non è uno stato in più: lo si capisce confrontando.
  const [risultato, setRisultato] = useState({ url: null, versione: -1, dati: null, errore: null })

  useEffect(() => {
    if (url === null) return

    // Se nel frattempo l'url cambia, la risposta vecchia va ignorata
    let annullato = false

    getJson(url)
      .then((dati) => {
        if (!annullato) setRisultato({ url, versione, dati, errore: null })
      })
      .catch((e) => {
        if (!annullato) {
          setRisultato((vecchio) => ({
            url,
            versione,
            dati: vecchio.url === url ? vecchio.dati : null,
            errore: e.message,
          }))
        }
      })

    // Funzione di pulizia: React la chiama prima di ricaricare o quando la schermata si chiude
    return () => {
      annullato = true
    }
  }, [url, versione])

  const stessoUrl = url !== null && risultato.url === url
  const aggiornato = stessoUrl && risultato.versione === versione

  return {
    dati: stessoUrl ? risultato.dati : null,
    caricamento: url !== null && !aggiornato,
    errore: aggiornato ? risultato.errore : null,
    setDati: (nuovi) =>
      setRisultato((vecchio) => ({
        ...vecchio,
        dati: typeof nuovi === 'function' ? nuovi(vecchio.dati) : nuovi,
      })),
    ricarica: () => setVersione((v) => v + 1),
  }
}

// Hook personalizzato per le azioni che modificano dati (salva, elimina, disattiva...).
// esegui(funzione) blocca i pulsanti mentre lavora e raccoglie l'eventuale errore.
// Restituisce true se è andato tutto bene, false se c'è stato un errore.
export function useAzione() {
  const [inCorso, setInCorso] = useState(false)
  const [errore, setErrore] = useState(null)

  async function esegui(funzione) {
    setInCorso(true)
    setErrore(null)
    try {
      await funzione()
      return true
    } catch (e) {
      setErrore(e.message)
      return false
    } finally {
      setInCorso(false)
    }
  }

  return { inCorso, errore, setErrore, esegui }
}
