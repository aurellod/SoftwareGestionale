import { useState } from 'react'
import { ArrowRightLeft, Check, CircleCheck, ClipboardCheck, House, PackageMinus, PackagePlus, SlidersHorizontal } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { getJson, invia } from '../api.js'
import CampoQuantita from '../componenti/CampoQuantita.jsx'
import Indietro from '../componenti/Indietro.jsx'
import { Caricamento, Errore } from '../componenti/Messaggi.jsx'
import { arrotonda, leggiNumero, numero, scriviNumero } from '../formato.js'
import { useAzione, useDati } from '../hooks.js'

// Una schermata, una domanda: "Quanti ne hai usati?", "Quanti ne sono arrivati?"...
// L'azione arriva dall'indirizzo: /furgoni/:idUbicazione/pezzo/:idArticolo/:azione
const AZIONI = {
  usa: { titolo: 'Usa materiale', domanda: 'Quanti ne hai usati?', conferma: 'Conferma uso', Icona: PackageMinus },
  carica: { titolo: 'Carica materiale', domanda: 'Quanti ne sono arrivati?', conferma: 'Conferma carico', Icona: PackagePlus },
  sposta: { titolo: 'Sposta su un altro furgone', domanda: 'Quanti ne sposti?', conferma: 'Conferma spostamento', Icona: ArrowRightLeft },
  correggi: { titolo: 'Correggi dopo un conteggio', domanda: 'Quanti ne hai contati?', conferma: 'Conferma conteggio', Icona: ClipboardCheck },
  soglia: { titolo: 'Soglia minima', domanda: 'Avvisami quando ne restano', conferma: 'Salva soglia', Icona: SlidersHorizontal },
}

function AzionePezzo() {
  const { idUbicazione, idArticolo, azione } = useParams()
  const config = AZIONI[azione]

  const furgone = useDati(`/api/ubicazioni/${idUbicazione}`)
  const articolo = useDati(`/api/articoli/${idArticolo}`)
  const giacenze = useDati(`/api/giacenze?idUbicazione=${idUbicazione}&idArticolo=${idArticolo}`)
  const furgoni = useDati(azione === 'sposta' ? '/api/ubicazioni' : null)

  if (!config) return <p className="vuoto">Pagina non trovata.</p>

  const caricamento = [furgone, articolo, giacenze, furgoni].some((d) => d.caricamento && !d.dati)
  const errore = furgone.errore ?? articolo.errore ?? giacenze.errore ?? furgoni.errore
  if (caricamento) return <Caricamento />
  if (errore) return <Errore>{errore}</Errore>

  return (
    <Modulo
      // key: dopo un'azione riuscita, "Usa un altro" riparte da un modulo pulito
      key={`${idUbicazione}-${idArticolo}-${azione}`}
      azione={azione}
      config={config}
      furgone={furgone.dati}
      articolo={articolo.dati}
      giacenza={giacenze.dati[0] ?? null}
      altriFurgoni={(furgoni.dati ?? []).filter((f) => f.idUbicazione !== Number(idUbicazione))}
    />
  )
}

function Modulo({ azione, config, furgone, articolo, giacenza, altriFurgoni }) {
  const unita = articolo.unitaMisura
  const attuale = giacenza?.quantita ?? 0
  const nuovoSulFurgone = giacenza === null
  const pezzo = `/furgoni/${furgone.idUbicazione}/pezzo/${articolo.idArticolo}`

  // Nella correzione e nella soglia si parte dal valore attuale: si aggiusta con − e +
  const iniziale = { correggi: scriviNumero(attuale), soglia: scriviNumero(giacenza?.sogliaMinima ?? 0) }[azione] ?? ''
  const [quantita, setQuantita] = useState(iniziale)
  const [soglia, setSoglia] = useState('0') // solo quando si carica un articolo nuovo sul furgone
  const [idArrivo, setIdArrivo] = useState(altriFurgoni.length === 1 ? String(altriFurgoni[0].idUbicazione) : '')
  const [note, setNote] = useState('')
  const [esito, setEsito] = useState(null)
  const operazione = useAzione()

  const q = (valore) => `${numero(valore)} ${unita}`

  // Controlli prima di chiamare l'API: restituisce il messaggio d'errore oppure null
  function controlla(valore) {
    if (Number.isNaN(valore)) return 'Scrivi la quantità.'
    if (azione === 'soglia' || azione === 'correggi') {
      if (valore < 0) return 'Il numero non può essere negativo.'
      if (azione === 'correggi' && arrotonda(valore - attuale) === 0)
        return 'È uguale a quella registrata: non c’è niente da correggere.'
      return null
    }
    if (valore <= 0) return 'La quantità deve essere maggiore di 0.'
    if ((azione === 'usa' || azione === 'sposta') && valore > attuale)
      return `Sul furgone ce ne sono solo ${q(attuale)}.`
    if (azione === 'sposta' && !idArrivo) return 'Scegli il furgone di arrivo.'
    return null
  }

  // La chiamata all'API giusta per ogni azione (regola R5 per origine e destinazione)
  async function esegui(valore) {
    const movimento = (tipo, origine, destinazione, quantitaMovimento, notaPredefinita) =>
      invia('/api/movimenti', 'POST', {
        tipoMovimento: tipo,
        idArticolo: articolo.idArticolo,
        quantita: quantitaMovimento,
        idUbicazioneOrigine: origine,
        idUbicazioneDestinazione: destinazione,
        note: note.trim() || notaPredefinita || null,
      })

    const u = furgone.idUbicazione
    switch (azione) {
      case 'usa':
        await movimento('Uso', u, null, valore)
        return `Usati ${q(valore)} dal furgone ${furgone.nomeUbicazione}.`
      case 'carica': {
        await movimento('Carico', null, u, valore)
        // Prima il carico, poi la soglia: così non parte un avviso "da ordinare" inutile
        const s = leggiNumero(soglia)
        if (nuovoSulFurgone && s > 0)
          await invia(`/api/giacenze/${articolo.idArticolo}/${u}/soglia`, 'PUT', { sogliaMinima: s })
        return `Caricati ${q(valore)} sul furgone ${furgone.nomeUbicazione}.`
      }
      case 'sposta': {
        const arrivo = altriFurgoni.find((f) => f.idUbicazione === Number(idArrivo))
        await movimento('Trasferimento', u, arrivo.idUbicazione, valore)
        return `Spostati ${q(valore)} da ${furgone.nomeUbicazione} a ${arrivo.nomeUbicazione}.`
      }
      case 'correggi': {
        // Si registra solo la differenza: in più va sulla destinazione, in meno sull'origine
        const differenza = arrotonda(valore - attuale)
        const nota = `Conteggio: ${q(valore)} (prima ${q(attuale)})`
        if (differenza > 0) await movimento('Correzione', null, u, differenza, nota)
        else await movimento('Correzione', u, null, -differenza, nota)
        return `Quantità corretta: da ${q(attuale)} a ${q(valore)}.`
      }
      case 'soglia':
        await invia(`/api/giacenze/${articolo.idArticolo}/${u}/soglia`, 'PUT', { sogliaMinima: valore })
        return `Soglia impostata: avviso quando ne restano ${q(valore)}.`
      default:
        throw new Error('Azione sconosciuta.')
    }
  }

  async function conferma(evento) {
    evento.preventDefault()
    const valore = arrotonda(leggiNumero(quantita))
    const problema = controlla(valore)
    if (problema) {
      operazione.setErrore(problema)
      return
    }

    await operazione.esegui(async () => {
      const testo = await esegui(valore)
      // Rilegge la giacenza per mostrare quanto c'è adesso e se è da ordinare
      const [aggiornata] = await getJson(
        `/api/giacenze?idUbicazione=${furgone.idUbicazione}&idArticolo=${articolo.idArticolo}`,
      )
      setEsito({ testo, giacenza: aggiornata ?? null })
    })
  }

  if (esito) {
    return <Esito azione={azione} esito={esito} furgone={furgone} articolo={articolo} pezzo={pezzo} />
  }

  const { Icona } = config

  return (
    <>
      <Indietro to={nuovoSulFurgone ? `/furgoni/${furgone.idUbicazione}/carica` : pezzo}>Indietro</Indietro>
      <p className="sopratitolo">
        <Icona aria-hidden="true" />
        {config.titolo}
      </p>
      <h1>{articolo.nomeArticolo}</h1>
      <p className="info">
        {nuovoSulFurgone
          ? `Non è ancora sul furgone ${furgone.nomeUbicazione}.`
          : `Sul furgone ${furgone.nomeUbicazione} ce ne sono ${q(attuale)}.`}
      </p>

      <form onSubmit={conferma} className="modulo">
        {azione === 'sposta' && (
          <fieldset>
            <legend>Su quale furgone?</legend>
            <div className="scelte scelte-colonna">
              {altriFurgoni.map((f) => (
                <label key={f.idUbicazione} className="scelta">
                  <input
                    type="radio"
                    name="arrivo"
                    value={f.idUbicazione}
                    checked={idArrivo === String(f.idUbicazione)}
                    onChange={(e) => setIdArrivo(e.target.value)}
                  />
                  {f.nomeUbicazione}
                  {f.targa && <small> {f.targa}</small>}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <CampoQuantita
          etichetta={config.domanda}
          valore={quantita}
          onCambia={setQuantita}
          unita={unita}
          massimo={azione === 'usa' || azione === 'sposta' ? attuale : undefined}
          autoFocus
        />

        {azione === 'carica' && nuovoSulFurgone && (
          <CampoQuantita
            etichetta="Avvisami quando ne restano (soglia minima)"
            valore={soglia}
            onCambia={setSoglia}
            unita={unita}
          />
        )}

        {azione !== 'soglia' && (
          <label className="campo">
            Nota (facoltativa)
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder={azione === 'usa' ? 'Per esempio il cantiere' : ''}
            />
          </label>
        )}

        {azione === 'correggi' && (
          <p className="nota">Scrivi quanti ne hai contati davvero sul furgone: la differenza la calcola l’app.</p>
        )}

        {operazione.errore && <Errore>{operazione.errore}</Errore>}

        <button type="submit" className="pulsante pulsante-primario pulsante-blocco" disabled={operazione.inCorso}>
          <Check aria-hidden="true" />
          {operazione.inCorso ? 'Salvo…' : config.conferma}
        </button>
      </form>
    </>
  )
}

// Dopo la conferma: cosa è successo, quanto ne resta e dove andare adesso
function Esito({ azione, esito, furgone, articolo, pezzo }) {
  const g = esito.giacenza
  const u = furgone.idUbicazione

  const prossimo = {
    usa: { a: `/furgoni/${u}?azione=usa`, testo: 'Usa un altro pezzo' },
    carica: { a: `/furgoni/${u}/carica`, testo: 'Carica un altro articolo' },
  }[azione] ?? { a: pezzo, testo: 'Torna al pezzo' }

  return (
    <section className="esito">
      <CircleCheck aria-hidden="true" className="esito-icona" />
      <h1>Fatto</h1>
      <p role="status">{esito.testo}</p>

      {g && (
        <p className="info">
          {articolo.nomeArticolo}: ora ce ne sono <strong>{numero(g.quantita)} {g.unitaMisura}</strong> sul furgone{' '}
          {furgone.nomeUbicazione}.
        </p>
      )}
      {g?.statoRiordino === 'DaOrdinare' && (
        <Errore>
          È arrivato alla soglia: l’ho messo nella lista <Link to="/da-ordinare">Da ordinare</Link>.
        </Errore>
      )}

      <div className="modulo">
        <Link to={prossimo.a} className="pulsante pulsante-primario pulsante-blocco">
          {prossimo.testo}
        </Link>
        <Link to={`/furgoni/${u}`} className="pulsante pulsante-blocco">
          Torna al furgone
        </Link>
        <Link to="/" className="pulsante pulsante-blocco">
          <House aria-hidden="true" />
          Torna alla home
        </Link>
      </div>
    </section>
  )
}

export default AzionePezzo
