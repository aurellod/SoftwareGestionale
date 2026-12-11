import { useState } from 'react'
import { ArrowRight, Check, CircleCheck, House, PackageSearch, Plus, Truck } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { invia } from '../api.js'
import CampoQuantita from '../componenti/CampoQuantita.jsx'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { leggiNumero, numero } from '../formato.js'
import { useAzione, useDati } from '../hooks.js'

// Procedura guidata in 3 passi:
// 1. i dati dell'articolo  2. su quale furgone, quanti e la soglia  3. fatto
// Con ?furgone=2 (da "Carica materiale") il furgone è già scelto.
const UNITA = [
  { valore: 'pz', nome: 'pezzi' },
  { valore: 'm', nome: 'metri' },
  { valore: 'kg', nome: 'chili' },
  { valore: 'l', nome: 'litri' },
  { valore: 'conf', nome: 'confezioni' },
]

function NuovoArticolo() {
  const [parametri] = useSearchParams()
  const furgoneIniziale = parametri.get('furgone') ?? ''

  // Ogni nuovo giro della procedura riparte da un componente pulito
  const [giro, setGiro] = useState(0)
  return <Procedura key={giro} furgoneIniziale={furgoneIniziale} onRicomincia={() => setGiro((g) => g + 1)} />
}

function Procedura({ furgoneIniziale, onRicomincia }) {
  const [passo, setPasso] = useState(1)
  const [articolo, setArticolo] = useState(null) // l'articolo creato al passo 1
  const [posizione, setPosizione] = useState(null) // dove è stato messo al passo 2

  const indietro = furgoneIniziale ? `/furgoni/${furgoneIniziale}/carica` : '/'

  return (
    <>
      {passo === 1 && <Indietro to={indietro}>Indietro</Indietro>}
      <p className="sopratitolo">
        <PackageSearch aria-hidden="true" />
        Nuovo articolo · passo {passo} di 3
      </p>
      <div className="passi" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={n <= passo ? 'fatto' : ''} />
        ))}
      </div>

      {passo === 1 && (
        <PassoDati
          onCreato={(creato) => {
            setArticolo(creato)
            setPasso(2)
          }}
        />
      )}
      {passo === 2 && (
        <PassoFurgone
          articolo={articolo}
          furgoneIniziale={furgoneIniziale}
          onFatto={(dove) => {
            setPosizione(dove)
            setPasso(3)
          }}
        />
      )}
      {passo === 3 && <PassoFatto articolo={articolo} posizione={posizione} onAltro={onRicomincia} />}
    </>
  )
}

// ---------- Passo 1: i dati ----------
function PassoDati({ onCreato }) {
  const categorie = useDati('/api/categorie')
  const azione = useAzione()

  const [nome, setNome] = useState('')
  const [idCategoria, setIdCategoria] = useState('')
  const [unita, setUnita] = useState('pz')
  const [codice, setCodice] = useState('')
  const [nuovaCategoria, setNuovaCategoria] = useState(null) // null = casella chiusa

  async function creaCategoria() {
    if (!nuovaCategoria?.trim()) return
    await azione.esegui(async () => {
      const creata = await invia('/api/categorie', 'POST', { nomeCategoria: nuovaCategoria.trim() })
      categorie.ricarica()
      setIdCategoria(String(creata.idCategoria))
      setNuovaCategoria(null)
    })
  }

  async function avanti(evento) {
    evento.preventDefault()
    if (!idCategoria) {
      azione.setErrore('Scegli la categoria, oppure creane una nuova.')
      return
    }
    await azione.esegui(async () => {
      const creato = await invia('/api/articoli', 'POST', {
        nomeArticolo: nome.trim(),
        idCategoria: Number(idCategoria),
        unitaMisura: unita,
        codiceArticolo: codice.trim() || null,
      })
      onCreato(creato)
    })
  }

  if (categorie.caricamento && !categorie.dati) return <Caricamento />

  return (
    <>
      <h1>Che articolo è?</h1>
      <form onSubmit={avanti} className="modulo">
        <label className="campo">
          Nome
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            maxLength={150}
            placeholder="Per esempio: Raccordo a gomito 1/2"
            autoFocus
          />
        </label>

        <div className="campo">
          <label htmlFor="categoria">Categoria</label>
          {categorie.dati?.length > 0 && (
            <select id="categoria" value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)}>
              <option value="">Scegli una categoria</option>
              {categorie.dati.map((c) => (
                <option key={c.idCategoria} value={c.idCategoria}>
                  {c.nomeCategoria}
                </option>
              ))}
            </select>
          )}
          {nuovaCategoria === null ? (
            <button type="button" className="pulsante pulsante-piccolo" onClick={() => setNuovaCategoria('')}>
              <Plus aria-hidden="true" />
              Nuova categoria
            </button>
          ) : (
            <div className="campo-con-pulsante">
              <input
                aria-label="Nome della nuova categoria"
                value={nuovaCategoria}
                onChange={(e) => setNuovaCategoria(e.target.value)}
                maxLength={100}
                placeholder="Nome della categoria"
              />
              <button type="button" className="pulsante" onClick={creaCategoria} disabled={azione.inCorso}>
                Crea
              </button>
            </div>
          )}
        </div>

        <fieldset>
          <legend>Come si conta?</legend>
          <div className="scelte scelte-unita">
            {UNITA.map((u) => (
              <label key={u.valore} className="scelta">
                <input
                  type="radio"
                  name="unita"
                  value={u.valore}
                  checked={unita === u.valore}
                  onChange={(e) => setUnita(e.target.value)}
                />
                {u.valore} <small>{u.nome}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="campo">
          Codice (facoltativo)
          <input value={codice} onChange={(e) => setCodice(e.target.value)} maxLength={50} />
        </label>

        {azione.errore && <Errore>{azione.errore}</Errore>}

        <button type="submit" className="pulsante pulsante-primario pulsante-blocco" disabled={azione.inCorso}>
          Avanti
          <ArrowRight aria-hidden="true" />
        </button>
      </form>
    </>
  )
}

// ---------- Passo 2: su quale furgone ----------
function PassoFurgone({ articolo, furgoneIniziale, onFatto }) {
  const furgoni = useDati('/api/ubicazioni')
  const azione = useAzione()
  const [idFurgone, setIdFurgone] = useState(furgoneIniziale)
  const [quantita, setQuantita] = useState('')
  const [soglia, setSoglia] = useState('0')

  async function salva(evento) {
    evento.preventDefault()
    const q = leggiNumero(quantita)
    const s = leggiNumero(soglia)
    if (!idFurgone) return azione.setErrore('Scegli il furgone.')
    if (Number.isNaN(q) || q < 0) return azione.setErrore('Scrivi quanti ce ne sono adesso (anche 0).')
    if (Number.isNaN(s) || s < 0) return azione.setErrore('La soglia deve essere 0 o più.')

    const u = Number(idFurgone)
    await azione.esegui(async () => {
      // Prima il carico (crea la giacenza), poi la soglia: così non parte un avviso inutile.
      // Con quantità 0 la giacenza la crea l'impostazione della soglia.
      if (q > 0) {
        await invia('/api/movimenti', 'POST', {
          tipoMovimento: 'Carico',
          idArticolo: articolo.idArticolo,
          quantita: q,
          idUbicazioneOrigine: null,
          idUbicazioneDestinazione: u,
          note: 'Primo carico',
        })
      }
      if (q === 0 || s > 0) {
        await invia(`/api/giacenze/${articolo.idArticolo}/${u}/soglia`, 'PUT', { sogliaMinima: s })
      }
      const furgone = furgoni.dati.find((f) => f.idUbicazione === u)
      onFatto({ furgone, quantita: q, soglia: s })
    })
  }

  if (furgoni.caricamento && !furgoni.dati) return <Caricamento />

  return (
    <>
      <h1>Su quale furgone lo metti?</h1>
      <p className="info">Articolo creato: {articolo.nomeArticolo}</p>

      <form onSubmit={salva} className="modulo">
        <fieldset>
          <legend>Furgone</legend>
          <div className="scelte scelte-colonna">
            {furgoni.dati.map((f) => (
              <label key={f.idUbicazione} className="scelta">
                <input
                  type="radio"
                  name="furgone"
                  value={f.idUbicazione}
                  checked={idFurgone === String(f.idUbicazione)}
                  onChange={(e) => setIdFurgone(e.target.value)}
                />
                {f.nomeUbicazione}
                {f.targa && <small> {f.targa}</small>}
              </label>
            ))}
          </div>
        </fieldset>

        <CampoQuantita
          etichetta="Quanti ce ne sono adesso?"
          valore={quantita}
          onCambia={setQuantita}
          unita={articolo.unitaMisura}
        />
        <CampoQuantita
          etichetta="Avvisami quando ne restano (soglia minima)"
          valore={soglia}
          onCambia={setSoglia}
          unita={articolo.unitaMisura}
        />

        {azione.errore && <Errore>{azione.errore}</Errore>}

        <button type="submit" className="pulsante pulsante-primario pulsante-blocco" disabled={azione.inCorso}>
          <Truck aria-hidden="true" />
          Metti sul furgone
        </button>
        <button type="button" className="pulsante pulsante-blocco" onClick={() => onFatto(null)}>
          Salta, lo metto dopo
        </button>
      </form>
    </>
  )
}

// ---------- Passo 3: fatto ----------
function PassoFatto({ articolo, posizione, onAltro }) {
  const u = articolo.unitaMisura

  return (
    <section className="esito">
      <CircleCheck aria-hidden="true" className="esito-icona" />
      <h1>Fatto</h1>
      <p role="status">
        “{articolo.nomeArticolo}” è nel catalogo
        {posizione
          ? ` ed è sul furgone ${posizione.furgone.nomeUbicazione}: ${numero(posizione.quantita)} ${u}, avviso quando ne restano ${numero(posizione.soglia)} ${u}.`
          : '. Potrai metterlo su un furgone con “Carica materiale”.'}
      </p>

      <div className="modulo">
        {posizione && (
          <Link
            to={`/furgoni/${posizione.furgone.idUbicazione}/pezzo/${articolo.idArticolo}`}
            className="pulsante pulsante-primario pulsante-blocco"
          >
            Vai al pezzo sul furgone
          </Link>
        )}
        <button type="button" className="pulsante pulsante-blocco" onClick={onAltro}>
          <Check aria-hidden="true" />
          Inserisci un altro articolo
        </button>
        <Link to="/" className="pulsante pulsante-blocco">
          <House aria-hidden="true" />
          Torna alla home
        </Link>
      </div>
    </section>
  )
}

export default NuovoArticolo
