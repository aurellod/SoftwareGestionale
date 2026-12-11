import { useEffect, useState } from 'react'
import { ChevronRight, Settings, Truck } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { getJson } from '../api.js'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'

// Testi e destinazione cambiano se si arriva dalla home con un lavoro da fare
const PERCORSI = {
  usa: {
    titolo: 'Da quale furgone?',
    spiegazione: 'Scegli il furgone da cui hai preso il materiale.',
    destinazione: (id) => `/furgoni/${id}?azione=usa`,
  },
  carica: {
    titolo: 'Su quale furgone?',
    spiegazione: 'Scegli il furgone su cui carichi la merce arrivata.',
    destinazione: (id) => `/furgoni/${id}/carica`,
  },
}

// Elenco dei furgoni attivi. Ogni scheda porta alle giacenze del furgone
// e dice quanti articoli sono da ordinare.
// Con ?azione=usa oppure ?azione=carica è il primo passo di un percorso guidato.
function Furgoni() {
  const [parametri] = useSearchParams()
  const percorso = PERCORSI[parametri.get('azione')] ?? null

  const [furgoni, setFurgoni] = useState([])
  const [daOrdinare, setDaOrdinare] = useState([])
  const [caricamento, setCaricamento] = useState(true)
  const [errore, setErrore] = useState(null)

  // Parte dopo il primo disegno della schermata. [] = una volta sola.
  useEffect(() => {
    async function carica() {
      try {
        const [datiFurgoni, datiDaOrdinare] = await Promise.all([
          getJson('/api/ubicazioni'),
          getJson('/api/giacenze/da-ordinare'),
        ])
        setFurgoni(datiFurgoni)
        setDaOrdinare(datiDaOrdinare)
      } catch (e) {
        setErrore(e.message)
      } finally {
        setCaricamento(false)
      }
    }

    carica()
  }, [])

  if (caricamento) return <Caricamento />
  if (errore) return <Errore>{errore}</Errore>

  return (
    <>
      {percorso && <Indietro to="/">Home</Indietro>}
      <h1>{percorso ? percorso.titolo : 'Furgoni'}</h1>
      {percorso && <p className="nota">{percorso.spiegazione}</p>}

      {furgoni.length === 0 && <p className="vuoto">Nessun furgone. Aggiungine uno da “Gestisci furgoni”.</p>}

      <ul className="elenco">
        {furgoni.map((furgone) => {
          const quantiDaOrdinare = daOrdinare.filter((g) => g.idUbicazione === furgone.idUbicazione).length

          return (
            <li key={furgone.idUbicazione}>
              <Link
                to={percorso ? percorso.destinazione(furgone.idUbicazione) : `/furgoni/${furgone.idUbicazione}`}
                className="riga"
              >
                <Truck aria-hidden="true" className="riga-icona" />
                <span className="riga-corpo">
                  <span className="riga-titolo">{furgone.nomeUbicazione}</span>
                  {furgone.targa && <span className="riga-sotto">{furgone.targa}</span>}
                  {quantiDaOrdinare > 0 && (
                    <span className="etichetta etichetta-rossa">
                      {quantiDaOrdinare} da ordinare
                    </span>
                  )}
                </span>
                <ChevronRight aria-hidden="true" className="riga-freccia" />
              </Link>
            </li>
          )
        })}
      </ul>

      {!percorso && (
        <div className="azioni">
          <Link to="/furgoni/gestione" className="pulsante">
            <Settings aria-hidden="true" />
            Gestisci furgoni
          </Link>
        </div>
      )}
    </>
  )
}

export default Furgoni
