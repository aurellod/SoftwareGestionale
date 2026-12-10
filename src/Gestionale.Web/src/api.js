// Se la risposta è un errore, lancia un'eccezione con il messaggio dell'API
async function controlla(risposta) {
  if (!risposta.ok) {
    const problema = await risposta.json().catch(() => null)
    throw new Error(problema?.detail ?? `Errore ${risposta.status}`)
  }
}

// GET: restituisce il JSON della risposta
export async function getJson(url) {
  const risposta = await fetch(url)
  await controlla(risposta)
  return risposta.json()
}

// Restituisce il JSON della risposta, oppure null se l'API risponde 204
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