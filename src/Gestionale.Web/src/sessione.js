import { createContext, useContext, useEffect, useState } from 'react'

// La sessione (chi è collegato), a disposizione di tutte le schermate:
// const { utente, esci } = useSessione()
export const SessioneContext = createContext(null)
export const useSessione = () => useContext(SessioneContext)

// Evento lanciato da api.js quando una chiamata risponde 401 (sessione scaduta)
export const SESSIONE_SCADUTA = 'sessione-scaduta'

// Usato solo da App: chiede all'API chi è collegato e tiene lo stato della sessione.
// Con il login spento (sviluppo) l'API risponde sempre con l'utente: l'accesso non compare mai.
// stato: 'verifica' (sta chiedendo), 'fuori' (serve l'accesso), 'dentro', 'errore' (API non raggiungibile)
export function useStatoSessione() {
  const [utente, setUtente] = useState(undefined) // undefined = non ancora verificato, null = nessuno
  const [errore, setErrore] = useState(null)
  const [tentativo, setTentativo] = useState(0)

  // All'apertura: il browser manda da solo il cookie, l'API risponde con l'utente o con 401
  useEffect(() => {
    let annullato = false

    fetch('/api/accesso/io')
      .then(async (risposta) => {
        if (risposta.status === 401) return null
        if (!risposta.ok) throw new Error(`Errore ${risposta.status}`)
        return risposta.json()
      })
      .then((chi) => {
        if (!annullato) setUtente(chi)
      })
      .catch(() => {
        if (!annullato) setErrore('Il server non risponde. Controlla la connessione e riprova.')
      })

    return () => {
      annullato = true
    }
  }, [tentativo])

  // Se una chiamata qualsiasi risponde 401, si torna alla schermata di accesso
  useEffect(() => {
    const scaduta = () => setUtente(null)
    window.addEventListener(SESSIONE_SCADUTA, scaduta)
    return () => window.removeEventListener(SESSIONE_SCADUTA, scaduta)
  }, [])

  function riprova() {
    setErrore(null)
    setTentativo((t) => t + 1)
  }

  async function esci() {
    // Anche se la chiamata fallisce, nell'app si esce comunque
    await fetch('/api/accesso/esci', { method: 'POST' }).catch(() => {})
    setUtente(null)
  }

  let stato = 'dentro'
  if (errore) stato = 'errore'
  else if (utente === undefined) stato = 'verifica'
  else if (utente === null) stato = 'fuori'

  return { stato, utente, errore, entrato: setUtente, esci, riprova }
}
