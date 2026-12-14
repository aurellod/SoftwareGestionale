import { SESSIONE_SCADUTA } from './sessione.js'

// Se la risposta è un errore, lancia un'eccezione con il messaggio dell'API.
// - Errori delle regole (Problem di ASP.NET): il messaggio è nel campo "detail".
// - Errori di validazione dei DTO (400 automatico di [ApiController]): i messaggi sono in "errors".
// - 401: sessione scaduta o mai aperta, App torna alla schermata di accesso.
async function controlla(risposta) {
  if (risposta.status === 401) window.dispatchEvent(new Event(SESSIONE_SCADUTA))
  if (!risposta.ok) {
    const problema = await risposta.json().catch(() => null)
    const validazione = problema?.errors ? Object.values(problema.errors).flat().join(' ') : null
    throw new Error(problema?.detail ?? validazione ?? `Errore ${risposta.status}`)
  }
}

// GET: restituisce il JSON della risposta
export async function getJson(url) {
  const risposta = await fetch(url)
  await controlla(risposta)
  return risposta.json()
}

// POST, PUT o DELETE. Se passi "dati", li manda come JSON.
// Restituisce il JSON della risposta, oppure null se l'API risponde 204 (nessun contenuto).
export async function invia(url, metodo = 'POST', dati) {
  const opzioni = { method: metodo }

  if (dati !== undefined) {
    opzioni.headers = { 'Content-Type': 'application/json' }
    opzioni.body = JSON.stringify(dati)
  }

  const risposta = await fetch(url, opzioni)
  await controlla(risposta)
  return risposta.status === 204 ? null : risposta.json()
}
