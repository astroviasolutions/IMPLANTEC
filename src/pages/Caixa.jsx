import { useState } from 'react'
import { Plus, Lock, Unlock } from 'lucide-react'
import { useTable } from '../lib/db'
import { useClinica } from '../lib/settings'
import { ask, notify } from '../lib/dialog'
import { Modal, Field, PageHead, Empty, Stat } from '../components/ui'
import Cobrar from '../components/Cobrar'
import { brl, FORMAS, ymd, hm } from '../lib/util'
export default function Caixa() {
  const { rows, remove } = useTable('payments'), { rows: pt } = useTable('patients'), { rows: dn } = useTable('dentists'), { rows: fech, save: saveF, remove: rmF } = useTable('cash_closings'), { cfg } = useClinica()
  const [dia, setDia] = useState(ymd(new Date())), [n, setN] = useState(false), [fc, setFc] = useState(null)
  const doDia = rows.filter((p) => ymd(new Date(p.data)) === dia).sort((a, b) => b.data.localeCompare(a.data))
  const total = doDia.reduce((s, p) => s + Number(p.valor), 0), descontos = doDia.reduce((s, p) => s + Number(p.desconto || 0), 0)
  const porForma = Object.keys(FORMAS).map((k) => [k, doDia.filter((p) => p.forma === k).reduce((s, p) => s + Number(p.valor), 0)]).filter(([, v]) => v > 0)
  const dinheiro = doDia.filter((p) => p.forma === 'dinheiro').reduce((s, p) => s + Number(p.valor), 0), esperado = dinheiro + Number(cfg.fundo_troco || 0)
  const fechado = fech.find((f) => f.data === dia)
  const fecha = async (e) => { e.preventDefault(); await saveF({ data: dia, esperado, contado: Number(fc.contado), diferenca: Number(fc.contado) - esperado, total, obs: fc.obs, fechado_em: new Date().toISOString() }); setFc(null); notify('Caixa fechado.') }
  return (<>
    <PageHead title="Caixa" sub="Recebimentos e fechamento do dia">
      {fechado ? <button className="btn btn-ghost" onClick={async () => (await ask('Reabrir o caixa deste dia?')) && rmF(fechado.id)}><Unlock size={16} />Reabrir</button> : <button className="btn btn-ghost" onClick={() => setFc({ contado: '', obs: '' })}><Lock size={16} />Fechar caixa</button>}
      <button className="btn btn-primary" onClick={() => setN(true)}><Plus size={16} />Novo recebimento</button></PageHead>
    <div className="flex items-center gap-3 mb-4 flex-wrap"><input type="date" className="input !w-auto" value={dia} onChange={(e) => setDia(e.target.value)} aria-label="Dia" />
      {fechado && <span className="chip bg-emerald-100 text-emerald-800 !text-sm">Caixa fechado · {fechado.diferenca === 0 ? 'bateu certinho' : `diferença ${brl(fechado.diferenca)}`}</span>}</div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5"><Stat label="Total do dia" value={brl(total)} accent="text-emerald-700" hint={descontos > 0 ? `Descontos: ${brl(descontos)}` : undefined} />{porForma.map(([k, v]) => <Stat key={k} label={FORMAS[k]} value={brl(v)} />)}</div>
    {doDia.length === 0 ? <div className="card"><Empty>Nenhum recebimento neste dia.</Empty></div> : <div className="card divide-y divide-line">{doDia.map((p) => <div key={p.id} className="px-4 py-3 flex items-center gap-3"><span className="text-sm text-slate-500 w-12">{hm(new Date(p.data))}</span><span className="flex-1 min-w-0"><b className="block truncate">{pt.find((x) => x.id === p.patient_id)?.nome || 'Sem paciente'}</b><span className="text-xs text-slate-500">{FORMAS[p.forma]}{p.parcelas > 1 ? ` ${p.parcelas}x` : ''} · {dn.find((d) => d.id === p.dentist_id)?.nome}{p.obs ? ' · ' + p.obs : ''}</span></span><b>{brl(p.valor)}</b>{!fechado && <button className="text-xs text-rose-700 underline" onClick={async () => (await ask('Estornar este recebimento? Ele sai do caixa, do financeiro e das comissões.')) && remove(p.id)}>estornar</button>}</div>)}</div>}
    {n && <Cobrar onClose={() => setN(false)} />}
    {fc && <Modal title="Fechar caixa" onClose={() => setFc(null)}><form onSubmit={fecha}>
      <p className="text-sm text-slate-600 mb-3">Conte o dinheiro da gaveta e digite abaixo. A diferença fica registrada no fechamento.</p>
      <div className="bg-slate-50 rounded-xl p-3 text-sm mb-3 space-y-1"><div className="flex justify-between"><span>Dinheiro recebido</span><b>{brl(dinheiro)}</b></div><div className="flex justify-between"><span>Fundo de troco</span><b>{brl(cfg.fundo_troco)}</b></div><div className="flex justify-between border-t border-line pt-1"><span>Esperado na gaveta</span><b>{brl(esperado)}</b></div></div>
      <Field label="Dinheiro contado (R$)"><input className="input" required type="number" step="0.01" min="0" value={fc.contado} onChange={(e) => setFc({ ...fc, contado: e.target.value })} /></Field>
      {fc.contado !== '' && <p className={`text-sm mb-3 font-semibold ${Number(fc.contado) === esperado ? 'text-emerald-700' : 'text-rose-700'}`}>{Number(fc.contado) === esperado ? 'Bateu certinho.' : `Diferença de ${brl(Number(fc.contado) - esperado)}`}</p>}
      <Field label="Observação"><input className="input" value={fc.obs} onChange={(e) => setFc({ ...fc, obs: e.target.value })} /></Field>
      <button className="btn btn-primary w-full">Confirmar fechamento</button></form></Modal>}
  </>)
}
