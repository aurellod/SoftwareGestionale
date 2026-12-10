import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getJson, invia } from '../api.js'

// Lista "Da ordinare"
function DaOrdinare() {
  const [giacenze, setGiacenze] = useState([])
  const [caricamento, setCaricamento] = useState(true)
  const [errore, setErrore] = useState(null)
  const [inInvio, setInInvio] = useState(false)

  useEffect(() => {
    async function carica() {
      try {
        const dati = await getJson('/api/giacenze/da-ordinare?includiOrdinati=true')
        setGiacenze(dati)
      } catch (e) {
        setErrore(e.message)
      } finally {
        setCaricamento(false)
      }
    }

    carica()
  }, [])

  // Parte quando si preme "Ordinato" su una riga
  async function segnaOrdinato(giacenza) {
    setInInvio(true)
    setErrore(null)

    try {
      await invia(`/api/giacenze/${giacenza.idArticolo}/${giacenza.idUbicazione}/ordinato`)
      setGiacenze((attuali) =>
        attuali.map((g) =>
          g.idArticolo === giacenza.idArticolo && g.idUbicazione === giacenza.idUbicazione
            ? { ...g, statoRiordino: 'Ordinato' }
            : g,
        ),
      )
    } catch (e) {
      setErrore(e.message)
    } finally {
      setInInvio(false)
    }
  }

  // Dati derivati: si ricalcolano a ogni disegno
  const daOrdinare = giacenze.filter((g) => g.statoRiordino === 'DaOrdinare')
  const ordinati = giacenze.filter((g) => g.statoRiordino === 'Ordinato')

  if (caricamento) return <p>Caricamento…</p>

  return (
    <>
      <h1>Da ordinare</h1>

      {errore && <p>Errore: {errore}</p>}

      {daOrdinare.length === 0 && <p>Niente da ordinare.</p>}

      <ul>
        {daOrdinare.map((giacenza) => (
          <li key={`${giacenza.idArticolo}-${giacenza.idUbicazione}`}>
            {giacenza.nomeArticolo} su{' '}
            <Link to={`/furgoni/${giacenza.idUbicazione}`}>{giacenza.nomeUbicazione}</Link>
            : {giacenza.quantita} {giacenza.unitaMisura} (soglia {giacenza.sogliaMinima}){' '}
            <button type="button" disabled={inInvio} onClick={() => segnaOrdinato(giacenza)}>
              Ordinato
            </button>
          </li>
        ))}
      </ul>

    {/* Sezione "Già ordinati": compare solo se c'è qualcosa */}
      {ordinati.length > 0 && (
        <>
          <h2>Già ordinati</h2>
          <ul>
            {ordinati.map((giacenza) => (
              <li key={`${giacenza.idArticolo}-${giacenza.idUbicazione}`}>
                {giacenza.nomeArticolo} su{' '}
                <Link to={`/furgoni/${giacenza.idUbicazione}`}>{giacenza.nomeUbicazione}</Link>
                : {giacenza.quantita} {giacenza.unitaMisura} (soglia {giacenza.sogliaMinima})
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
export default DaOrdinare