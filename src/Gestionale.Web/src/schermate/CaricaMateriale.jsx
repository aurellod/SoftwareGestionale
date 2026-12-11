import { useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { numero } from '../formato.js'
import { useDati } from '../hooks.js'

// "Cosa è arrivato?": si sceglie l'articolo dal catalogo, poi si apre la domanda "Quanti?".
// Se l'articolo non è mai stato inserito, si passa alla procedura "Nuovo articolo".
function CaricaMateriale() {
  const { idUbicazione } = useParams()

  const furgone = useDati(`/api/ubicazioni/${idUbicazione}`)
  const articoli = useDati('/api/articoli') // solo gli attivi
  const giacenze = useDati(`/api/giacenze?idUbicazione=${idUbicazione}`)
  const [cerca, setCerca] = useState('')

  const caricamento = [furgone, articoli, giacenze].some((d) => d.caricamento && !d.dati)
  const errore = furgone.errore ?? articoli.errore ?? giacenze.errore
  if (caricamento) return <Caricamento />
  if (errore) return <Errore>{errore}</Errore>

  // Quanto ce n'è già sul furgone, per articolo
  const sulFurgone = new Map(giacenze.dati.map((g) => [g.idArticolo, g]))

  const testo = cerca.trim().toLowerCase()
  const visibili = articoli.dati.filter(
    (a) => a.nomeArticolo.toLowerCase().includes(testo) || (a.codiceArticolo ?? '').toLowerCase().includes(testo),
  )

  return (
    <>
      <Indietro to={`/furgoni/${idUbicazione}`}>{furgone.dati.nomeUbicazione}</Indietro>
      <h1>Cosa è arrivato?</h1>
      <p className="nota">Scegli l’articolo da caricare sul furgone {furgone.dati.nomeUbicazione}.</p>

      <label className="campo">
        Cerca nel catalogo
        <input
          type="search"
          value={cerca}
          onChange={(e) => setCerca(e.target.value)}
          placeholder="Nome o codice"
          autoFocus
        />
      </label>

      <div className="azioni">
        <Link to={`/articoli/nuovo?furgone=${idUbicazione}`} className="pulsante pulsante-blocco">
          <Plus aria-hidden="true" />
          È un articolo nuovo, mai inserito
        </Link>
      </div>

      {visibili.length === 0 && (
        <p className="vuoto">
          {articoli.dati.length === 0 ? 'Il catalogo è vuoto: inserisci il primo articolo.' : 'Nessun articolo trovato.'}
        </p>
      )}

      <ul className="elenco">
        {visibili.map((a) => {
          const g = sulFurgone.get(a.idArticolo)
          return (
            <li key={a.idArticolo}>
              <Link to={`/furgoni/${idUbicazione}/pezzo/${a.idArticolo}/carica`} className="riga">
                <span className="riga-corpo">
                  <span className="riga-titolo">{a.nomeArticolo}</span>
                  <span className="riga-sotto">
                    {g ? `Sul furgone: ${numero(g.quantita)} ${a.unitaMisura}` : 'Non ancora sul furgone'}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="riga-freccia" />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export default CaricaMateriale
