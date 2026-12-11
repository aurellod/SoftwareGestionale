import { useState } from 'react'
import { ChevronRight, History, PackagePlus } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { numero } from '../formato.js'
import { useDati } from '../hooks.js'

// La pagina di un furgone: cosa c'è a bordo, con una ricerca.
// Toccando un pezzo si apre la sua scheda con le azioni (usa, carica, sposta, correggi).
// Con ?azione=usa (dalla home, "Usa materiale") toccando un pezzo si va dritti a "Usa".
function GiacenzeFurgone() {
  const { idUbicazione } = useParams()
  const [parametri] = useSearchParams()
  const perUsare = parametri.get('azione') === 'usa'

  const furgone = useDati(`/api/ubicazioni/${idUbicazione}`)
  const giacenze = useDati(`/api/giacenze?idUbicazione=${idUbicazione}`)
  const [cerca, setCerca] = useState('')

  if (furgone.caricamento && !furgone.dati) return <Caricamento />
  if (furgone.errore) {
    return (
      <>
        <Indietro to="/furgoni">Furgoni</Indietro>
        <Errore>{furgone.errore}</Errore>
      </>
    )
  }

  const attivo = furgone.dati.attivo
  const testo = cerca.trim().toLowerCase()
  const visibili = (giacenze.dati ?? []).filter((g) => g.nomeArticolo.toLowerCase().includes(testo))

  // Dove porta il tocco su un pezzo
  const destinazione = (g) =>
    `/furgoni/${idUbicazione}/pezzo/${g.idArticolo}${perUsare ? '/usa' : ''}`

  return (
    <>
      {perUsare ? (
        <Indietro to="/furgoni?azione=usa">Cambia furgone</Indietro>
      ) : (
        <Indietro to="/furgoni">Furgoni</Indietro>
      )}
      <h1>{furgone.dati.nomeUbicazione}</h1>
      {furgone.dati.targa && <p className="nota">Targa {furgone.dati.targa}</p>}

      {!attivo && (
        <Errore>
          Furgone disattivato. Si può riattivare da <Link to="/furgoni/gestione">Gestisci furgoni</Link>.
        </Errore>
      )}

      {perUsare ? (
        <p className="info">Tocca il pezzo che hai usato.</p>
      ) : (
        attivo && (
          <div className="azioni">
            <Link to={`/furgoni/${idUbicazione}/carica`} className="pulsante pulsante-primario">
              <PackagePlus aria-hidden="true" />
              Carica materiale
            </Link>
            <Link to={`/movimenti?idUbicazione=${idUbicazione}`} className="pulsante">
              <History aria-hidden="true" />
              Storico
            </Link>
          </div>
        )
      )}

      {giacenze.caricamento && !giacenze.dati && <Caricamento />}
      {giacenze.errore && <Errore>{giacenze.errore}</Errore>}

      {giacenze.dati && giacenze.dati.length === 0 && (
        <p className="vuoto">
          Il furgone è vuoto. Usa “Carica materiale” per mettere il primo articolo.
        </p>
      )}

      {giacenze.dati && giacenze.dati.length > 0 && (
        <>
          <label className="campo">
            Cerca sul furgone
            <input type="search" value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder="Nome del pezzo" />
          </label>

          {visibili.length === 0 && <p className="vuoto">Nessun pezzo con questo nome sul furgone.</p>}

          <ul className="elenco">
            {visibili.map((g) => (
              <li key={g.idArticolo}>
                <Link to={destinazione(g)} className="riga">
                  <span className="riga-corpo">
                    <span className="riga-titolo">{g.nomeArticolo}</span>
                    <span className="riga-sotto">
                      Soglia {numero(g.sogliaMinima)} {g.unitaMisura}
                    </span>
                    {g.statoRiordino === 'DaOrdinare' && <span className="etichetta etichetta-rossa">Da ordinare</span>}
                    {g.statoRiordino === 'Ordinato' && <span className="etichetta etichetta-arancio">Ordinato</span>}
                  </span>
                  <span className={`riga-valore${g.quantita === 0 ? ' riga-valore-allarme' : ''}`}>
                    {numero(g.quantita)}
                    <small>{g.unitaMisura}</small>
                  </span>
                  <ChevronRight aria-hidden="true" className="riga-freccia" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default GiacenzeFurgone
