// Funzioni di formattazione e costanti condivise dalle schermate

// 2.5 -> "2,5"; 10 -> "10" (al massimo due decimali, come nel database)
export function numero(valore) {
  return Number(valore).toLocaleString('it-IT', { maximumFractionDigits: 2 })
}

// "2026-12-10T19:42:00Z" -> "10/12/26, 20:42" (ora italiana)
export function dataOra(testoIso) {
  return new Date(testoIso).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })
}

// Arrotonda a due decimali, come fa l'API
export function arrotonda(valore) {
  return Math.round(valore * 100) / 100
}

// Legge una quantità scritta nel campo: accetta "2,5" e "2.5". Campo vuoto -> NaN
export function leggiNumero(testo) {
  const pulito = String(testo).trim().replace(',', '.')
  return pulito === '' ? NaN : Number(pulito)
}

// Scrive un numero nel campo, con la virgola come si usa in Italia
export function scriviNumero(valore) {
  return String(arrotonda(valore)).replace('.', ',')
}

// Pezzi e confezioni si contano: solo numeri interi. Metri, chili e litri anche con i decimali.
export function quantitaIntera(unitaMisura) {
  return unitaMisura === 'pz' || unitaMisura === 'conf'
}

// Le unità di misura accettate dall'API (AllowedValues in ArticoloRequest)
export const UNITA_MISURA = ['pz', 'm', 'kg', 'l', 'conf']

// Stato di riordino -> testo da mostrare (Ok non mostra niente)
export function testoStato(statoRiordino) {
  if (statoRiordino === 'DaOrdinare') return 'Da ordinare'
  if (statoRiordino === 'Ordinato') return 'Ordinato'
  return ''
}

// Descrive un movimento dello storico in una riga
export function descriviMovimento(m) {
  const quantita = `${numero(m.quantita)} ${m.unitaMisura}`

  switch (m.tipoMovimento) {
    case 'Carico':
      return `Carico di ${quantita} su ${m.nomeUbicazioneDestinazione}`
    case 'Uso':
      return `Uso di ${quantita} da ${m.nomeUbicazioneOrigine}`
    case 'Trasferimento':
      return `Trasferimento di ${quantita} da ${m.nomeUbicazioneOrigine} a ${m.nomeUbicazioneDestinazione}`
    case 'Correzione':
      return m.idUbicazioneDestinazione !== null
        ? `Correzione +${quantita} su ${m.nomeUbicazioneDestinazione}`
        : `Correzione −${quantita} su ${m.nomeUbicazioneOrigine}`
    default:
      return `${m.tipoMovimento} di ${quantita}`
  }
}
