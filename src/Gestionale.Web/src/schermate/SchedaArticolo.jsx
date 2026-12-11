import { useState } from 'react'
import { Check, ChevronRight, History, Power, RotateCcw, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { invia } from '../api.js'
import FinestraConferma from '../componenti/FinestraConferma.jsx'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Conferma, Errore } from '../componenti/Messaggi.jsx'
import { numero, UNITA_MISURA } from '../formato.js'
import { useAzione, useDati } from '../hooks.js'

// Scheda di un articolo esistente (/articoli/:idArticolo): modifica, dove si trova, disattiva o elimina.
// Gli articoli nuovi si creano con la procedura guidata (NuovoArticolo).
function SchedaArticolo() {
  const { idArticolo } = useParams()

  // key: passando da un articolo all'altro la scheda riparte da zero
  return <Scheda key={idArticolo} idArticolo={idArticolo} />
}

function Scheda({ idArticolo }) {
  const naviga = useNavigate()

  const categorie = useDati('/api/categorie')
  const articolo = useDati(`/api/articoli/${idArticolo}`)
  const giacenze = useDati(`/api/giacenze?idArticolo=${idArticolo}`)
  const azione = useAzione()
  const [messaggio, setMessaggio] = useState(null)
  const [chiediConferma, setChiediConferma] = useState(false) // popup di Elimina

  async function salva(dati) {
    setMessaggio(null)
    const ok = await azione.esegui(() => invia(`/api/articoli/${idArticolo}`, 'PUT', dati))
    if (ok) {
      setMessaggio('Modifiche salvate.')
      articolo.ricarica()
    }
  }

  async function cambiaAttivo() {
    setMessaggio(null)
    const operazione = articolo.dati.attivo ? 'disattiva' : 'riattiva'
    const ok = await azione.esegui(() => invia(`/api/articoli/${idArticolo}/${operazione}`))
    if (ok) {
      setMessaggio(articolo.dati.attivo ? 'Articolo disattivato.' : 'Articolo riattivato.')
      articolo.ricarica()
      giacenze.ricarica()
    }
  }

  async function elimina() {
    setChiediConferma(false)
    setMessaggio(null)
    const ok = await azione.esegui(() => invia(`/api/articoli/${idArticolo}`, 'DELETE'))
    if (ok) naviga('/articoli', { replace: true })
  }

  if (categorie.caricamento || (articolo.caricamento && !articolo.dati)) return <Caricamento />
  if (categorie.errore || articolo.errore) {
    return (
      <>
        <Indietro to="/articoli">Articoli</Indietro>
        <Errore>{categorie.errore ?? articolo.errore}</Errore>
      </>
    )
  }

  const senzaCategorie = categorie.dati.length === 0

  return (
    <>
      <Indietro to="/articoli">Articoli</Indietro>
      <h1>{articolo.dati.nomeArticolo}</h1>

      {!articolo.dati.attivo && (
        <Errore>Articolo disattivato: non compare negli elenchi né nelle scelte. Lo storico resta.</Errore>
      )}

      {messaggio && <Conferma>{messaggio}</Conferma>}
      {azione.errore && <Errore>{azione.errore}</Errore>}

      <section className="scheda">
        {senzaCategorie ? (
          <p className="nota">
            Prima serve almeno una categoria. <Link to="/categorie">Crea una categoria</Link>
          </p>
        ) : (
          <ModuloArticolo
            iniziale={articolo.dati}
            categorie={categorie.dati}
            inCorso={azione.inCorso}
            testoPulsante="Salva modifiche"
            onSalva={salva}
          />
        )}
      </section>

      <h2>Dove si trova</h2>
      {giacenze.errore && <Errore>{giacenze.errore}</Errore>}
      {giacenze.dati && giacenze.dati.length === 0 && <p className="vuoto">Non è su nessun furgone.</p>}
      {giacenze.dati && giacenze.dati.length > 0 && (
        <ul className="elenco">
          {giacenze.dati.map((g) => (
            <li key={g.idUbicazione}>
              <Link to={`/furgoni/${g.idUbicazione}/pezzo/${g.idArticolo}`} className="riga">
                <span className="riga-corpo">
                  <span className="riga-titolo">{g.nomeUbicazione}</span>
                  <span className="riga-sotto">Soglia {numero(g.sogliaMinima)}</span>
                  {g.statoRiordino === 'DaOrdinare' && <span className="etichetta etichetta-rossa">Da ordinare</span>}
                  {g.statoRiordino === 'Ordinato' && <span className="etichetta etichetta-arancio">Ordinato</span>}
                </span>
                <span className="riga-valore">
                  {numero(g.quantita)}
                  <small>{g.unitaMisura}</small>
                </span>
                <ChevronRight aria-hidden="true" className="riga-freccia" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="nota">
        Totale su tutti i furgoni: {numero(articolo.dati.quantitaTotale)} {articolo.dati.unitaMisura}
      </p>

      <div className="azioni">
        <Link to={`/movimenti?idArticolo=${idArticolo}`} className="pulsante">
          <History aria-hidden="true" />
          Storico
        </Link>
      </div>

      <h2>Gestione</h2>
      <div className="azioni">
        <button type="button" className="pulsante" onClick={cambiaAttivo} disabled={azione.inCorso}>
          {articolo.dati.attivo ? <Power aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
          {articolo.dati.attivo ? 'Disattiva' : 'Riattiva'}
        </button>
        <button
          type="button"
          className="pulsante pulsante-pericolo"
          onClick={() => setChiediConferma(true)}
          disabled={azione.inCorso}
        >
          <Trash2 aria-hidden="true" />
          Elimina
        </button>
      </div>
      {/* CR 11/12, regola sospesa: "Si può eliminare solo un articolo mai usato. Se ha movimenti o giacenze, usa Disattiva." */}
      <p className="nota">
        Disattiva: l'articolo sparisce dagli elenchi ma lo storico resta. Elimina: cancella anche il suo materiale sui
        furgoni e i suoi movimenti.
      </p>

      {chiediConferma && (
        <FinestraConferma
          titolo={`Eliminare "${articolo.dati.nomeArticolo}"?`}
          testoConferma="Elimina articolo"
          onConferma={elimina}
          onAnnulla={() => setChiediConferma(false)}
        >
          <p>
            Verranno cancellati anche il materiale registrato sui furgoni e tutti i suoi movimenti nello storico.
          </p>
          <p>
            <strong>Non si può annullare.</strong>
          </p>
        </FinestraConferma>
      )}
    </>
  )
}

// Il modulo con i campi dell'articolo. Tiene i valori nel suo stato
// e li passa a onSalva già pronti per l'API (ArticoloRequest).
function ModuloArticolo({ iniziale, categorie, inCorso, testoPulsante, onSalva }) {
  const [nome, setNome] = useState(iniziale.nomeArticolo)
  const [idCategoria, setIdCategoria] = useState(String(iniziale.idCategoria))
  const [unita, setUnita] = useState(iniziale.unitaMisura)
  const [codice, setCodice] = useState(iniziale.codiceArticolo ?? '')

  function invio(evento) {
    evento.preventDefault()
    onSalva({
      nomeArticolo: nome.trim(),
      idCategoria: Number(idCategoria),
      unitaMisura: unita,
      codiceArticolo: codice.trim() === '' ? null : codice.trim(),
    })
  }

  return (
    <form onSubmit={invio} className="modulo">
      <label className="campo">
        Nome
        <input value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={150} />
      </label>
      <label className="campo">
        Categoria
        <select value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)} required>
          <option value="">Scegli una categoria</option>
          {categorie.map((c) => (
            <option key={c.idCategoria} value={c.idCategoria}>
              {c.nomeCategoria}
            </option>
          ))}
        </select>
      </label>
      <label className="campo">
        Unità di misura
        <select value={unita} onChange={(e) => setUnita(e.target.value)}>
          {UNITA_MISURA.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </label>
      <label className="campo">
        Codice (facoltativo)
        <input value={codice} onChange={(e) => setCodice(e.target.value)} maxLength={50} />
      </label>
      <button type="submit" className="pulsante pulsante-primario pulsante-blocco" disabled={inCorso}>
        <Check aria-hidden="true" />
        {testoPulsante}
      </button>
    </form>
  )
}

export default SchedaArticolo
