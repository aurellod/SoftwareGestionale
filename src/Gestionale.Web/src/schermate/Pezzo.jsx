import { ArrowRightLeft, ChevronRight, ClipboardCheck, History, Info, PackageMinus, PackagePlus, SlidersHorizontal } from 'lucide-react'
import { Link, useParams } from 'react-router'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { numero } from '../formato.js'
import { useDati } from '../hooks.js'

// La scheda di un pezzo sul furgone: quanto ce n'è e cosa si può fare.
// Ogni pulsante apre una schermata con una sola domanda (AzionePezzo).
function Pezzo() {
  const { idUbicazione, idArticolo } = useParams()

  const furgone = useDati(`/api/ubicazioni/${idUbicazione}`)
  const articolo = useDati(`/api/articoli/${idArticolo}`)
  const giacenze = useDati(`/api/giacenze?idUbicazione=${idUbicazione}&idArticolo=${idArticolo}`)
  const furgoni = useDati('/api/ubicazioni')

  const caricamento = [furgone, articolo, giacenze, furgoni].some((d) => d.caricamento && !d.dati)
  const errore = furgone.errore ?? articolo.errore ?? giacenze.errore ?? furgoni.errore

  if (caricamento) return <Caricamento />
  if (errore) {
    return (
      <>
        <Indietro to={`/furgoni/${idUbicazione}`}>Furgone</Indietro>
        <Errore>{errore}</Errore>
      </>
    )
  }

  const giacenza = giacenze.dati[0] ?? null
  const base = `/furgoni/${idUbicazione}/pezzo/${idArticolo}`
  const ciSonoAltriFurgoni = furgoni.dati.some((f) => f.idUbicazione !== Number(idUbicazione))

  return (
    <>
      <Indietro to={`/furgoni/${idUbicazione}`}>{furgone.dati.nomeUbicazione}</Indietro>
      <h1>{articolo.dati.nomeArticolo}</h1>
      <p className="nota">
        {articolo.dati.codiceArticolo && `${articolo.dati.codiceArticolo} · `}
        {articolo.dati.nomeCategoria}
      </p>

      {giacenza === null ? (
        <>
          <p className="vuoto">Questo articolo non è sul furgone {furgone.dati.nomeUbicazione}.</p>
          <Link to={`${base}/carica`} className="pulsante pulsante-primario pulsante-blocco">
            <PackagePlus aria-hidden="true" />
            Caricalo sul furgone
          </Link>
        </>
      ) : (
        <>
          <section className="scheda riepilogo">
            <span className="riepilogo-numero">
              {numero(giacenza.quantita)} <small>{giacenza.unitaMisura}</small>
            </span>
            <span className="nota">sul furgone {furgone.dati.nomeUbicazione}</span>
            {giacenza.statoRiordino === 'DaOrdinare' && <span className="etichetta etichetta-rossa">Da ordinare</span>}
            {giacenza.statoRiordino === 'Ordinato' && <span className="etichetta etichetta-arancio">Ordinato</span>}
          </section>

          <div className="griglia-home">
            <Link
              to={`${base}/usa`}
              className={`tessera tessera-piccola tessera-primaria${giacenza.quantita === 0 ? ' tessera-spenta' : ''}`}
            >
              <PackageMinus aria-hidden="true" />
              <strong>Usa</strong>
              <span>ne ho preso qualcuno</span>
            </Link>
            <Link to={`${base}/carica`} className="tessera tessera-piccola">
              <PackagePlus aria-hidden="true" />
              <strong>Carica</strong>
              <span>ne sono arrivati</span>
            </Link>
            {ciSonoAltriFurgoni && (
              <Link to={`${base}/sposta`} className="tessera tessera-piccola">
                <ArrowRightLeft aria-hidden="true" />
                <strong>Sposta</strong>
                <span>su un altro furgone</span>
              </Link>
            )}
            <Link to={`${base}/correggi`} className="tessera tessera-piccola">
              <ClipboardCheck aria-hidden="true" />
              <strong>Correggi</strong>
              <span>li ho contati</span>
            </Link>
          </div>

          <ul className="elenco">
            <li>
              <Link to={`${base}/soglia`} className="riga">
                <SlidersHorizontal aria-hidden="true" className="riga-icona" />
                <span className="riga-corpo">
                  <span className="riga-titolo">Soglia minima</span>
                  <span className="riga-sotto">
                    Avviso quando scende a {numero(giacenza.sogliaMinima)} {giacenza.unitaMisura}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="riga-freccia" />
              </Link>
            </li>
            <li>
              <Link to={`/movimenti?idUbicazione=${idUbicazione}&idArticolo=${idArticolo}`} className="riga">
                <History aria-hidden="true" className="riga-icona" />
                <span className="riga-corpo riga-titolo">Storico di questo pezzo</span>
                <ChevronRight aria-hidden="true" className="riga-freccia" />
              </Link>
            </li>
            <li>
              <Link to={`/articoli/${idArticolo}`} className="riga">
                <Info aria-hidden="true" className="riga-icona" />
                <span className="riga-corpo riga-titolo">Scheda dell’articolo</span>
                <ChevronRight aria-hidden="true" className="riga-freccia" />
              </Link>
            </li>
          </ul>
        </>
      )}
    </>
  )
}

export default Pezzo
