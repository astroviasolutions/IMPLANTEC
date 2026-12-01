import { useEffect, useState } from 'react'
import { useTable } from '../lib/db'
import { Modal, Field } from './ui'
import { brl, FORMAS } from '../lib/util'
// Cobrança: a partir de uma consulta (appointment) ou avulsa. Vincula a orçamento se houver.
export default function Cobrar({ appointment, onClose, onDone }) {
  const { rows: pt } = useTable('patients'), { rows: sv } = useTable('services'), { rows: dn } = useTable('dentists'), { rows: bds } = useTable('budgets'), { rows: pays, save } = useTable('payments'), { save: saveAp } = useTable('appointments')
  const s = sv.find((x) => x.id === appointment?.service_id)
  const [f, setF] = useState({ patient_id: appointment?.patient_id || '', dentist_id: appointment?.dentist_id || dn[0]?.id, bruto: s ? s.preco : '', desconto: 0, forma: 'pix', parcelas: 1, budget_id: '', obs: s ? s.nome : '' })
  // O catálogo carrega de forma assíncrona: preenche valor e profissional assim que chegarem.
  useEffect(() => { if (s && f.bruto === '') setF((x) => ({ ...x, bruto: s.preco, obs: x.obs || s.nome })) }, [s?.id])
  useEffect(() => { if (!f.dentist_id && dn[0]) setF((x) => ({ ...x, dentist_id: dn[0].id })) }, [dn.length])
  const bruto = Number(f.bruto) || 0, desc = Math.min(Number(f.desconto) || 0, bruto), total = Math.max(0, bruto - desc)
  const orcs = bds.filter((b) => b.patient_id === f.patient_id && ['aberto', 'aprovado'].includes(b.status))
  const jaPago = appointment && pays.some((p) => p.appointment_id === appointment.id)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const salvar = async (e) => {
    e.preventDefault()
    await save({ patient_id: f.patient_id || null, dentist_id: f.dentist_id, appointment_id: appointment?.id || null, budget_id: f.budget_id || null, valor: total, desconto: desc, forma: f.forma, parcelas: f.forma === 'credito' ? Number(f.parcelas) : 1, obs: f.obs, data: new Date().toISOString() })
    if (appointment && appointment.status !== 'concluido') await saveAp({ ...appointment, status: 'concluido' })
    onDone?.(); onClose()
  }
  return (<Modal title={appointment ? 'Cobrar atendimento' : 'Novo recebimento'} onClose={onClose}><form onSubmit={salvar}>
    {jaPago && <p role="alert" className="text-sm bg-amber-50 text-amber-900 rounded-lg p-2.5 mb-3">Este atendimento já tem um recebimento registrado. Confira para não duplicar.</p>}
    <Field label="Paciente"><select className="input" value={f.patient_id} onChange={(e) => setF({ ...f, patient_id: e.target.value, budget_id: '' })} disabled={!!appointment?.patient_id}><option value="">{appointment?.nome_externo ? `${appointment.nome_externo} (sem ficha)` : '— Sem paciente —'}</option>{[...pt].sort((a, b) => a.nome.localeCompare(b.nome)).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Field>
    {orcs.length > 0 && <Field label="Abater de orçamento"><select className="input" value={f.budget_id} onChange={set('budget_id')}><option value="">— Não vincular —</option>{orcs.map((b) => <option key={b.id} value={b.id}>{b.itens.map((i) => i.nome).join(', ').slice(0, 44)}</option>)}</select></Field>}
    <div className="grid grid-cols-2 gap-3"><Field label="Valor (R$)"><input className="input" required type="number" step="0.01" min="0.01" value={f.bruto} onChange={set('bruto')} /></Field>
      <Field label="Desconto (R$)"><input className="input" type="number" step="0.01" min="0" value={f.desconto} onChange={set('desconto')} /></Field>
      <Field label="Forma de pagamento"><select className="input" value={f.forma} onChange={set('forma')}>{Object.entries(FORMAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      {f.forma === 'credito' ? <Field label="Parcelas"><select className="input" value={f.parcelas} onChange={set('parcelas')}>{[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n}x</option>)}</select></Field> : <span />}</div>
    <Field label="Profissional (comissão)"><select className="input" value={f.dentist_id} onChange={set('dentist_id')}>{dn.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}</select></Field>
    <Field label="Observação"><input className="input" value={f.obs} onChange={set('obs')} /></Field>
    <div className="flex items-center justify-between bg-ink text-white rounded-xl px-4 py-3 mb-3"><span>Total a receber</span><b className="text-xl">{brl(total)}</b></div>
    {f.forma === 'credito' && f.parcelas > 1 && <p className="text-sm text-slate-500 mb-3">{f.parcelas}x de {brl(total / f.parcelas)}</p>}
    <button className="btn btn-primary w-full" disabled={total <= 0}>Registrar recebimento{appointment ? ' e concluir' : ''}</button></form></Modal>)
}
