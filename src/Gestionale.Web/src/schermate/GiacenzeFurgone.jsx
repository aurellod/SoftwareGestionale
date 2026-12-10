import { useEffect, useState } from 'react'
import { getJson } from '../api.js'
import { Link, useParams } from 'react-router'

//Elenco del materiale in giacenza nei furgoni.
// Le giacenze di un furgone. Riceve da App il furgone scelto e cosa fare per tornare indietro.
function GiacenzeFurgone() {
    const { idUbicazione } = useParams()
    const [furgone, setFurgone] = useState(null)
    const [giacenze, setGiacenze] = useState([])
    const [caricamento, setCaricamento] = useState(true)
    const [errore, setErrore] = useState(null)

  useEffect(() => {
    async function carica() {
      try {
                const [datiFurgone, datiGiacenze] = await Promise.all([
          getJson(`/api/ubicazioni/${idUbicazione}`),
          getJson(`/api/giacenze?idUbicazione=${idUbicazione}`),
        ])
        setFurgone(datiFurgone)
        setGiacenze(datiGiacenze)
      } catch (e) {
        setErrore(e.message)
      } finally {
        setCaricamento(false)
      }
    }

    carica()
  }, [idUbicazione])
    return (
    <>
      <Link to="/furgoni">← Furgoni</Link>
      {furgone && <h1>{furgone.nomeUbicazione}</h1>}

      {caricamento && <p>Caricamento…</p>}
      {errore && <p>Errore: {errore}</p>}

      {!caricamento && !errore && giacenze.length === 0 && (
        <p>Nessun articolo su questo furgone.</p>
      )}

      <ul>
        {giacenze.map((giacenza) => (
          <li key={giacenza.idArticolo}>
            {giacenza.nomeArticolo}: {giacenza.quantita} {giacenza.unitaMisura} (soglia {giacenza.sogliaMinima})
            {giacenza.statoRiordino === 'DaOrdinare' && ' — Da ordinare'}
            {giacenza.statoRiordino === 'Ordinato' && ' — Ordinato'}
          </li>
        ))}
      </ul>
    </>
  )
}

export default GiacenzeFurgone