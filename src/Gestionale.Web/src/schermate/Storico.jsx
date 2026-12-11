import { X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import IconaMovimento from '../componenti/IconaMovimento.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { dataOra, descriviMovimento } from '../formato.js'
import { useDati } from '../hooks.js'

// Storico dei movimenti, dal più recente. I filtri stanno nell'indirizzo
// (/movimenti?idUbicazione=1&idArticolo=5&dal=2026-12-01&al=2026-12-31)
function Storico() {
  const [parametri, setParametri] = useSearchParams()

  const idUbicazione = parametri.get('idUbicazione') ?? ''
  const idArticolo = parametri.get('idArticolo') ?? ''
  const dal = parametri.get('dal') ?? ''
  const al = parametri.get('al') ?? ''

  // Nei filtri servono anche furgoni e articoli disattivati: lo storico li conserva (R6)
  const furgoni = useDati('/api/ubicazioni?includiDisattivate=true')
  const articoli = useDati('/api/articoli?includiDisattivati=true')

  // L'indirizzo dell'API ha gli stessi filtri della pagina, solo quelli compilati
  const filtri = new URLSearchParams()
  if (idUbicazione) filtri.set('idUbicazione', idUbicazione)
  if (idArticolo) filtri.set('idArticolo', idArticolo)
  if (dal) filtri.set('dal', dal)
  if (al) filtri.set('al', al)
  const movimenti = useDati(`/api/movimenti?${filtri}`)

  // Cambiare un filtro cambia l'indirizzo: useDati vede un url nuovo e ricarica
  function cambiaFiltro(nome, valore) {
    const nuovi = new URLSearchParams(parametri)
    if (valore) nuovi.set(nome, valore)
    else nuovi.delete(nome)
    setParametri(nuovi, { replace: true })
  }

  const ciSonoFiltri = idUbicazione || idArticolo || dal || al

  return (
    <>
      <h1>Storico movimenti</h1>

      <section className="scheda">
        <div className="filtri">
          <label className="campo">
            Furgone
            <select value={idUbicazione} onChange={(e) => cambiaFiltro('idUbicazione', e.target.value)}>
              <option value="">Tutti i furgoni</option>
              {(furgoni.dati ?? []).map((f) => (
                <option key={f.idUbicazione} value={f.idUbicazione}>
                  {f.nomeUbicazione}
                  {!f.attivo && ' (disattivato)'}
                </option>
              ))}
            </select>
          </label>

          <label className="campo">
            Articolo
            <select value={idArticolo} onChange={(e) => cambiaFiltro('idArticolo', e.target.value)}>
              <option value="">Tutti gli articoli</option>
              {(articoli.dati ?? []).map((a) => (
                <option key={a.idArticolo} value={a.idArticolo}>
                  {a.nomeArticolo}
                  {!a.attivo && ' (disattivato)'}
                </option>
              ))}
            </select>
          </label>

          <div className="filtri-date">
            <label className="campo">
              Dal
              <input type="date" value={dal} onChange={(e) => cambiaFiltro('dal', e.target.value)} />
            </label>
            <label className="campo">
              Al
              <input type="date" value={al} onChange={(e) => cambiaFiltro('al', e.target.value)} />
            </label>
          </div>
        </div>

        {ciSonoFiltri && (
          <div className="azioni">
            <button type="button" className="pulsante pulsante-piccolo" onClick={() => setParametri({}, { replace: true })}>
              <X aria-hidden="true" />
              Togli i filtri
            </button>
          </div>
        )}
      </section>

      {movimenti.caricamento && <Caricamento />}
      {movimenti.errore && <Errore>{movimenti.errore}</Errore>}

      {movimenti.dati && !movimenti.caricamento && (
        <>
          {movimenti.dati.length === 0 && <p className="vuoto">Nessun movimento.</p>}

          <ul className="elenco">
            {movimenti.dati.map((m) => (
              <li key={m.idMovimento} className="riga">
                <IconaMovimento tipo={m.tipoMovimento} className="riga-icona" />
                <div className="riga-corpo">
                  <Link to={`/articoli/${m.idArticolo}`} className="riga-titolo">
                    {m.nomeArticolo}
                  </Link>
                  <span className="riga-sotto">{descriviMovimento(m)}</span>
                  <span className="riga-sotto">
                    {dataOra(m.dataMovimento)}
                    {m.note && ` · ${m.note}`}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          {/* L'API restituisce al massimo 200 movimenti */}
          {movimenti.dati.length === 200 && (
            <p className="nota">Sono mostrati gli ultimi 200 movimenti: usa i filtri per vedere quelli più vecchi.</p>
          )}
        </>
      )}
    </>
  )
}

export default Storico
