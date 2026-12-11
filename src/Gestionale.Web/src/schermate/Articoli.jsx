import { useState } from 'react'
import { ChevronRight, Plus, Tags } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { numero } from '../formato.js'
import { useDati } from '../hooks.js'

// Catalogo degli articoli
function Articoli() {
  const [parametri] = useSearchParams()
  const articoli = useDati('/api/articoli?includiDisattivati=true')
  const categorie = useDati('/api/categorie')

  const [cerca, setCerca] = useState('')
  const [idCategoria, setIdCategoria] = useState(parametri.get('categoria') ?? '')
  const [mostraDisattivati, setMostraDisattivati] = useState(false)

  const testo = cerca.trim().toLowerCase()
  const visibili = (articoli.dati ?? []).filter(
    (a) =>
      (mostraDisattivati || a.attivo) &&
      (idCategoria === '' || a.idCategoria === Number(idCategoria)) &&
      (a.nomeArticolo.toLowerCase().includes(testo) || (a.codiceArticolo ?? '').toLowerCase().includes(testo)),
  )

  return (
    <>
      <h1>Articoli</h1>

      <div className="azioni">
        <Link to="/articoli/nuovo" className="pulsante pulsante-primario">
          <Plus aria-hidden="true" />
          Nuovo articolo
        </Link>
        <Link to="/categorie" className="pulsante">
          <Tags aria-hidden="true" />
          Categorie
        </Link>
      </div>

      <section className="scheda">
        <div className="filtri">
          <label className="campo">
            Cerca
            <input type="search" value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder="Nome o codice" />
          </label>
          <label className="campo">
            Categoria
            <select value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)}>
              <option value="">Tutte le categorie</option>
              {(categorie.dati ?? []).map((c) => (
                <option key={c.idCategoria} value={c.idCategoria}>
                  {c.nomeCategoria}
                </option>
              ))}
            </select>
          </label>
          <label className="campo campo-in-linea">
            <input type="checkbox" checked={mostraDisattivati} onChange={(e) => setMostraDisattivati(e.target.checked)} />
            Mostra anche i disattivati
          </label>
        </div>
      </section>

      {articoli.caricamento && <Caricamento />}
      {articoli.errore && <Errore>{articoli.errore}</Errore>}

      {articoli.dati && (
        <>
          {visibili.length === 0 && (
            <p className="vuoto">
              {articoli.dati.length === 0 ? 'Il catalogo è vuoto.' : 'Nessun articolo corrisponde ai filtri.'}
            </p>
          )}

          <ul className="elenco">
            {visibili.map((a) => (
              <li key={a.idArticolo}>
                <Link to={`/articoli/${a.idArticolo}`} className="riga">
                  <span className="riga-corpo">
                    <span className="riga-titolo">{a.nomeArticolo}</span>
                    <span className="riga-sotto">
                      {a.codiceArticolo && `${a.codiceArticolo} · `}
                      {a.nomeCategoria}
                    </span>
                    {!a.attivo && <span className="etichetta etichetta-grigia">Disattivato</span>}
                  </span>
                  <span className="riga-valore">
                    {numero(a.quantitaTotale)}
                    <small>{a.unitaMisura}</small>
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

export default Articoli
