import { useState } from 'react'
import { Pencil, Plus, Power, RotateCcw, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { invia } from '../api.js'
import FinestraConferma from '../componenti/FinestraConferma.jsx'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Conferma, Errore } from '../componenti/Messaggi.jsx'
import { useAzione, useDati } from '../hooks.js'

// Gestione dei furgoni: aggiungi, modifica nome e targa, disattiva, riattiva, elimina.
function GestioneFurgoni() {
  const furgoni = useDati('/api/ubicazioni?includiDisattivate=true')
  const azione = useAzione()
  const [nome, setNome] = useState('')
  const [targa, setTarga] = useState('')
  const [messaggio, setMessaggio] = useState(null)
  const [daEliminare, setDaEliminare] = useState(null) // furgone del popup

  async function crea(evento) {
    evento.preventDefault()
    setMessaggio(null)
    const ok = await azione.esegui(() =>
      invia('/api/ubicazioni', 'POST', {
        nomeUbicazione: nome.trim(),
        tipoUbicazione: 'Furgone',
        targa: targa.trim() === '' ? null : targa.trim(),
      }),
    )
    if (ok) {
      setMessaggio(`Furgone "${nome.trim()}" aggiunto.`)
      setNome('')
      setTarga('')
      furgoni.ricarica()
    }
  }

  async function esegui(funzione, testoOk) {
    setMessaggio(null)
    const ok = await azione.esegui(funzione)
    if (ok) {
      if (testoOk) setMessaggio(testoOk)
      furgoni.ricarica()
    }
    return ok
  }

  const modifica = (f, dati) =>
    esegui(() => invia(`/api/ubicazioni/${f.idUbicazione}`, 'PUT', { ...dati, tipoUbicazione: f.tipoUbicazione }))

  const cambiaAttivo = (f) =>
    esegui(
      () => invia(`/api/ubicazioni/${f.idUbicazione}/${f.attivo ? 'disattiva' : 'riattiva'}`),
      f.attivo ? `"${f.nomeUbicazione}" disattivato.` : `"${f.nomeUbicazione}" riattivato.`,
    )

  function confermaEliminazione() {
    const f = daEliminare
    setDaEliminare(null)
    esegui(() => invia(`/api/ubicazioni/${f.idUbicazione}`, 'DELETE'), `"${f.nomeUbicazione}" eliminato.`)
  }

  return (
    <>
      <Indietro to="/furgoni">Furgoni</Indietro>
      <h1>Gestisci furgoni</h1>

      <section className="scheda">
        <h2>Nuovo furgone</h2>
        <form onSubmit={crea} className="modulo">
          <label className="campo">
            Nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={50} />
          </label>
          <label className="campo">
            Targa (facoltativa)
            <input value={targa} onChange={(e) => setTarga(e.target.value)} maxLength={10} />
          </label>
          <button type="submit" className="pulsante pulsante-primario" disabled={azione.inCorso}>
            <Plus aria-hidden="true" />
            Aggiungi furgone
          </button>
        </form>
      </section>

      {azione.errore && <Errore>{azione.errore}</Errore>}
      {messaggio && <Conferma>{messaggio}</Conferma>}

      {furgoni.caricamento && !furgoni.dati && <Caricamento />}
      {furgoni.errore && <Errore>{furgoni.errore}</Errore>}

      {furgoni.dati && (
        <>
          {furgoni.dati.length === 0 && <p className="vuoto">Nessun furgone.</p>}
          <ul className="elenco">
            {furgoni.dati.map((f) => (
              <RigaFurgone
                key={f.idUbicazione}
                furgone={f}
                inCorso={azione.inCorso}
                onModifica={modifica}
                onCambiaAttivo={cambiaAttivo}
                onElimina={setDaEliminare}
              />
            ))}
          </ul>
          <p className="nota">
            Disattiva: il furgone sparisce dagli elenchi ma lo storico resta. Elimina: cancella anche il suo
            materiale e i suoi movimenti.
          </p>
        </>
      )}

      {daEliminare && (
        <FinestraConferma
          titolo={`Eliminare "${daEliminare.nomeUbicazione}"?`}
          testoConferma="Elimina furgone"
          onConferma={confermaEliminazione}
          onAnnulla={() => setDaEliminare(null)}
        >
          <p>Verranno cancellati anche:</p>
          <ul>
            <li>il materiale registrato su questo furgone;</li>
            <li>i suoi movimenti nello storico, compresi gli spostamenti con altri furgoni.</li>
          </ul>
          <p>
            Le quantità degli altri furgoni non cambiano. <strong>Non si può annullare.</strong>
          </p>
        </FinestraConferma>
      )}
    </>
  )
}

function RigaFurgone({ furgone, inCorso, onModifica, onCambiaAttivo, onElimina }) {
  const [inModifica, setInModifica] = useState(false)
  const [nome, setNome] = useState(furgone.nomeUbicazione)
  const [targa, setTarga] = useState(furgone.targa ?? '')

  async function salva(evento) {
    evento.preventDefault()
    const ok = await onModifica(furgone, {
      nomeUbicazione: nome.trim(),
      targa: targa.trim() === '' ? null : targa.trim(),
    })
    if (ok) setInModifica(false)
  }

  function annulla() {
    setNome(furgone.nomeUbicazione)
    setTarga(furgone.targa ?? '')
    setInModifica(false)
  }

  if (inModifica) {
    return (
      <li className="riga riga-colonna">
        <form onSubmit={salva} className="modulo">
          <label className="campo">
            Nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={50} autoFocus />
          </label>
          <label className="campo">
            Targa
            <input value={targa} onChange={(e) => setTarga(e.target.value)} maxLength={10} />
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
          {furgone.attivo ? (
            <Link to={`/furgoni/${furgone.idUbicazione}`} className="riga-titolo">
              {furgone.nomeUbicazione}
            </Link>
          ) : (
            <span className="riga-titolo">{furgone.nomeUbicazione}</span>
          )}
          {furgone.targa && <span className="riga-sotto">{furgone.targa}</span>}
          {!furgone.attivo && <span className="etichetta etichetta-grigia">Disattivato</span>}
        </div>
      </div>
      <div className="azioni">
        <button type="button" className="pulsante pulsante-piccolo" onClick={() => setInModifica(true)} disabled={inCorso}>
          <Pencil aria-hidden="true" />
          Modifica
        </button>
        <button type="button" className="pulsante pulsante-piccolo" onClick={() => onCambiaAttivo(furgone)} disabled={inCorso}>
          {furgone.attivo ? <Power aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
          {furgone.attivo ? 'Disattiva' : 'Riattiva'}
        </button>
        {/* CR 11/12: sempre visibile. Prima solo dopo Disattiva: {!furgone.attivo && (...)} */}
        <button
          type="button"
          className="pulsante pulsante-piccolo pulsante-pericolo"
          onClick={() => onElimina(furgone)}
          disabled={inCorso}
        >
          <Trash2 aria-hidden="true" />
          Elimina
        </button>
      </div>
    </li>
  )
}

export default GestioneFurgoni
