import { useEffect, useState } from 'react'
import { Check, CircleCheck, PackagePlus } from 'lucide-react'
import { Link } from 'react-router'
import { getJson, invia } from '../api.js'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { numero } from '../formato.js'

// Lista "Da ordinare": gli articoli arrivati alla soglia, con il pulsante "Ordinato",
// e quelli già ordinati, in attesa che arrivino.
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
      // L'API ha confermato: aggiorno la riga anche qui, senza ricaricare la lista.
      // Non si modifica l'array esistente: se ne crea uno nuovo con la riga cambiata.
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

  if (caricamento) return <Caricamento />

  return (
    <>
      <h1>Da ordinare</h1>

      {errore && <Errore>{errore}</Errore>}

      {daOrdinare.length === 0 && (
        <p className="vuoto">
          <CircleCheck aria-hidden="true" />
          Niente da ordinare.
        </p>
      )}

      <ul className="elenco">
        {daOrdinare.map((giacenza) => (
          <li key={`${giacenza.idArticolo}-${giacenza.idUbicazione}`} className="riga riga-colonna">
            <div className="riga-alto">
              <div className="riga-corpo">
                <span className="riga-titolo">{giacenza.nomeArticolo}</span>
                <span className="riga-sotto">
                  su <Link to={`/furgoni/${giacenza.idUbicazione}`}>{giacenza.nomeUbicazione}</Link> · soglia{' '}
                  {numero(giacenza.sogliaMinima)}
                </span>
              </div>
              <div className="riga-valore riga-valore-allarme">
                {numero(giacenza.quantita)}
                <small>{giacenza.unitaMisura}</small>
              </div>
            </div>
            <div className="azioni">
              <button
                type="button"
                className="pulsante pulsante-primario"
                disabled={inInvio}
                onClick={() => segnaOrdinato(giacenza)}
              >
                <Check aria-hidden="true" />
                Ordinato
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Sezione "Già ordinati": compare solo se c'è qualcosa */}
      {ordinati.length > 0 && (
        <>
          <h2>Già ordinati</h2>
          <ul className="elenco">
            {ordinati.map((giacenza) => (
              <li key={`${giacenza.idArticolo}-${giacenza.idUbicazione}`} className="riga riga-colonna">
                <div className="riga-alto">
                  <div className="riga-corpo">
                    <span className="riga-titolo">{giacenza.nomeArticolo}</span>
                    <span className="riga-sotto">
                      su <Link to={`/furgoni/${giacenza.idUbicazione}`}>{giacenza.nomeUbicazione}</Link>
                    </span>
                    <span className="etichetta etichetta-arancio">In arrivo</span>
                  </div>
                  <div className="riga-valore">
                    {numero(giacenza.quantita)}
                    <small>{giacenza.unitaMisura}</small>
                  </div>
                </div>
                {/* Quando la merce arriva si registra il carico: se supera la soglia, lo stato torna Ok */}
                <div className="azioni">
                  <Link
                    to={`/furgoni/${giacenza.idUbicazione}/pezzo/${giacenza.idArticolo}/carica`}
                    className="pulsante"
                  >
                    <PackagePlus aria-hidden="true" />
                    Arrivato: registra il carico
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default DaOrdinare
