import { useId } from 'react'
import { Minus, Plus } from 'lucide-react'
import { leggiNumero, quantitaIntera, scriviNumero } from '../formato.js'

// Campo per scrivere una quantità, con i pulsanti − e + ai lati.
// È un campo di testo, non "number": così la rotellina del mouse e le frecce
// non cambiano il valore di nascosto, e si può scrivere la virgola ("2,5").
// Pezzi e confezioni accettano solo numeri interi.
//
// valore: il testo del campo (stringa); onCambia: riceve il nuovo testo.
function CampoQuantita({ etichetta, valore, onCambia, unita, minimo = 0, massimo, autoFocus }) {
  const id = useId()
  const intero = quantitaIntera(unita)
  const attuale = leggiNumero(valore)

  // Accetta solo cifre, più al massimo due decimali dove servono
  function scrivi(testo) {
    const regola = intero ? /^\d*$/ : /^\d*([.,]\d{0,2})?$/
    if (regola.test(testo)) onCambia(testo)
  }

  function cambiaDi(passo) {
    const partenza = Number.isNaN(attuale) ? 0 : attuale
    let nuovo = Math.max(minimo, partenza + passo)
    if (massimo !== undefined) nuovo = Math.min(massimo, nuovo)
    onCambia(scriviNumero(nuovo))
  }

  return (
    <div className="campo">
      <label htmlFor={id}>{etichetta}</label>
      <div className="quantita">
        <button
          type="button"
          className="pulsante"
          aria-label="Togli uno"
          onClick={() => cambiaDi(-1)}
          disabled={!Number.isNaN(attuale) && attuale <= minimo}
        >
          <Minus aria-hidden="true" />
        </button>
        <div className="quantita-valore">
          <input
            id={id}
            type="text"
            inputMode={intero ? 'numeric' : 'decimal'}
            autoComplete="off"
            value={valore}
            onChange={(e) => scrivi(e.target.value)}
            autoFocus={autoFocus}
          />
          <span className="quantita-unita">{unita}</span>
        </div>
        <button
          type="button"
          className="pulsante"
          aria-label="Aggiungi uno"
          onClick={() => cambiaDi(1)}
          disabled={massimo !== undefined && !Number.isNaN(attuale) && attuale >= massimo}
        >
          <Plus aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default CampoQuantita
