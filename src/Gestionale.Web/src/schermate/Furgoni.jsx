import { useEffect, useState } from 'react'
import { getJson } from '../api.js'
import { Link } from 'react-router'

function Furgoni() {
  const [furgoni, setFurgoni] = useState([])
  const [caricamento, setCaricamento] = useState(true)
  const [errore, setErrore] = useState(null)

  // Parte dopo il primo disegno della schermata. [] = una volta sola.
  useEffect(() => {
    async function carica() {
      try {
        const dati = await getJson('/api/ubicazioni')
        setFurgoni(dati)
      } catch (e) {
        setErrore(e.message)
      } finally {
        setCaricamento(false)
      }
    }

    carica()
  }, [])

  if (caricamento) return <p>Caricamento…</p>
  if (errore) return <p>Errore: {errore}</p>

  return (
    <>
      <h1>Furgoni</h1>

      {furgoni.length === 0 && <p>Nessun furgone.</p>}

      <ul>
        {furgoni.map((furgone) => (
          <li key={furgone.idUbicazione}>
            <Link to={`/furgoni/${furgone.idUbicazione}`}>
              {furgone.nomeUbicazione}
              {furgone.targa && ` — ${furgone.targa}`}
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
export default Furgoni