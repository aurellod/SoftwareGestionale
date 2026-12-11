import { ArrowRightLeft, ClipboardCheck, PackageMinus, PackagePlus } from 'lucide-react'

// L'icona di ogni tipo di movimento: la stessa nel modulo e nello storico
const ICONE = {
  Uso: PackageMinus,
  Carico: PackagePlus,
  Trasferimento: ArrowRightLeft,
  Correzione: ClipboardCheck,
}

function IconaMovimento({ tipo, ...altre }) {
  const Icona = ICONE[tipo] ?? PackagePlus
  return <Icona aria-hidden="true" {...altre} />
}

export default IconaMovimento
