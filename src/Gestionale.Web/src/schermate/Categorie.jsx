import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { invia } from '../api.js'
import FinestraConferma from '../componenti/FinestraConferma.jsx'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Conferma, Errore } from '../componenti/Messaggi.jsx'
import { useAzione, useDati } from '../hooks.js'

// Categorie (tipi di articolo): crea, rinomina, elimina.
// Eliminando una categoria si eliminano anche i suoi articoli, con il loro storico
function Categorie() {
  const categorie = useDati('/api/categorie')
  const azione = useAzione()
  const [nuovoNome, setNuovoNome] = useState('')
  const [messaggio, setMessaggio] = useState(null)
  const [daEliminare, setDaEliminare] = useState(null) // categoria del popup

  async function crea(evento) {
    evento.preventDefault()
    setMessaggio(null)
    const ok = await azione.esegui(() => invia('/api/categorie', 'POST', { nomeCategoria: nuovoNome.trim() }))
    if (ok) {
      setMessaggio(`Categoria "${nuovoNome.trim()}" creata.`)
      setNuovoNome('')
      categorie.ricarica()
    }
  }

  async function rinomina(categoria, nome) {
    setMessaggio(null)
    const ok = await azione.esegui(() =>
      invia(`/api/categorie/${categoria.idCategoria}`, 'PUT', { nomeCategoria: nome.trim() }),
    )
    if (ok) categorie.ricarica()
    return ok
  }

  async function confermaEliminazione() {
    const categoria = daEliminare
    setDaEliminare(null)
    setMessaggio(null)
    const ok = await azione.esegui(() => invia(`/api/categorie/${categoria.idCategoria}`, 'DELETE'))
    if (ok) {
      const quanti = categoria.numeroArticoli
      setMessaggio(
        `Categoria "${categoria.nomeCategoria}" eliminata` +
          (quanti > 0 ? ` insieme a ${testoArticoli(quanti)}.` : '.'),
      )
      categorie.ricarica()
    }
  }

  return (
    <>
      <Indietro to="/articoli">Articoli</Indietro>
      <h1>Categorie</h1>

      <section className="scheda">
        <form onSubmit={crea} className="modulo">
          <label className="campo">
            Nuova categoria
            <input value={nuovoNome} onChange={(e) => setNuovoNome(e.target.value)} required maxLength={100} />
          </label>
          <button type="submit" className="pulsante pulsante-primario" disabled={azione.inCorso}>
            <Plus aria-hidden="true" />
            Aggiungi categoria
          </button>
        </form>
      </section>

      {azione.errore && <Errore>{azione.errore}</Errore>}
      {messaggio && <Conferma>{messaggio}</Conferma>}

      {categorie.caricamento && !categorie.dati && <Caricamento />}
      {categorie.errore && <Errore>{categorie.errore}</Errore>}

      {categorie.dati && (
        <>
          {categorie.dati.length === 0 && <p className="vuoto">Nessuna categoria.</p>}
          <ul className="elenco">
            {categorie.dati.map((c) => (
              <RigaCategoria
                key={c.idCategoria}
                categoria={c}
                inCorso={azione.inCorso}
                onRinomina={rinomina}
                onElimina={setDaEliminare}
              />
            ))}
          </ul>
        </>
      )}

      {daEliminare && (
        <FinestraConferma
          titolo={`Eliminare la categoria "${daEliminare.nomeCategoria}"?`}
          testoConferma={daEliminare.numeroArticoli > 0 ? 'Elimina tutto' : 'Elimina'}
          onConferma={confermaEliminazione}
          onAnnulla={() => setDaEliminare(null)}
        >
          {daEliminare.numeroArticoli === 0 ? (
            <p>La categoria non contiene articoli.</p>
          ) : (
            <>
              <p>
                Contiene <strong>{testoArticoli(daEliminare.numeroArticoli)}</strong>. Si cancellano anche{' '}
                {daEliminare.numeroArticoli === 1 ? "l'articolo" : 'gli articoli'}, il loro materiale sui furgoni e
                tutti i loro movimenti nello storico.
              </p>
              <p>
                <strong>Non si può annullare.</strong>
              </p>
            </>
          )}
        </FinestraConferma>
      )}
    </>
  )
}

// 1 -> "1 articolo", 3 -> "3 articoli"
const testoArticoli = (n) => `${n} ${n === 1 ? 'articolo' : 'articoli'}`

// Una riga dell'elenco: normale, oppure con la casella per rinominare
function RigaCategoria({ categoria, inCorso, onRinomina, onElimina }) {
  const [inModifica, setInModifica] = useState(false)
  const [nome, setNome] = useState(categoria.nomeCategoria)

  async function conferma(evento) {
    evento.preventDefault()
    if (await onRinomina(categoria, nome)) setInModifica(false)
  }

  function annulla() {
    setNome(categoria.nomeCategoria)
    setInModifica(false)
  }

  if (inModifica) {
    return (
      <li className="riga riga-colonna">
        <form onSubmit={conferma} className="modulo">
          <label className="campo">
            Nuovo nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={100} autoFocus />
          </label>
          <div className="azioni">
            <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
              Salva
            </button>
            <button type="button" className="pulsante" onClick={annulla}>
              Annulla
            </button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className="riga riga-colonna">
      <div className="riga-alto">
        <div className="riga-corpo">
          <Link to={`/articoli?categoria=${categoria.idCategoria}`} className="riga-titolo">
            {categoria.nomeCategoria}
          </Link>
          <span className="riga-sotto">{testoArticoli(categoria.numeroArticoli)}</span>
        </div>
      </div>
      <div className="azioni">
        <button type="button" className="pulsante pulsante-piccolo" onClick={() => setInModifica(true)} disabled={inCorso}>
          <Pencil aria-hidden="true" />
          Rinomina
        </button>
        <button
          type="button"
          className="pulsante pulsante-piccolo pulsante-pericolo"
          onClick={() => onElimina(categoria)}
          disabled={inCorso}
        >
          <Trash2 aria-hidden="true" />
          Elimina
        </button>
      </div>
    </li>
  )
}

export default Categorie
