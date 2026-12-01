import { useState } from 'react'
import { Plus, Copy } from 'lucide-react'
import { useTable } from '../lib/db'
import { ask, notify } from '../lib/dialog'
import { Modal, Field, PageHead, Empty, Stat } from '../components/ui'
import { brl, ymd } from '../lib/util'
const CATS = ['Fixa', 'Materiais', 'Laboratório', 'Equipe', 'Marketing', 'Impostos', 'Outros']
export default function Financeiro() {
  const { rows: pay } = useTable('payments'), { rows: ex, save, remove } = useTable('expenses')
  const [mes, setMes] = useState(ymd(new Date()).slice(0, 7)), [n, setN] = useState(null), [filtro, setFiltro] = useState('todas')
  const r = pay.filter((p) => ymd(new Date(p.data)).startsWith(mes)).reduce((s, p) => s + Number(p.valor), 0)
  const dm = ex.filter((e) => (e.data || '').startsWith(mes)).sort((a, b) => a.data.localeCompare(b.data)), d = dm.reduce((s, e) => s + Number(e.valor), 0), pend = dm.filter((e) => e.pago === false).reduce((s, e) => s + Number(e.valor), 0), l = r - d
  const vis = dm.filter((e) => filtro === 'todas' || (filtro === 'pendentes' ? e.pago === false : e.pago !== false))
  const hoje = ymd(new Date())
  const copiar = async () => {
    const [a, m] = mes.split('-').map(Number), ant = new Date(a, m - 2, 1), antStr = ymd(ant).slice(0, 7), fonte = ex.filter((e) => (e.data || '').startsWith(antStr) && e.categoria === 'Fixa')
    if (!fonte.length) return notify('Não há despesas fixas no mês anterior para copiar.')
    if (!(await ask(`Copiar ${fonte.length} despesa(s) fixa(s) de ${ant.toLocaleDateString('pt-BR', { month: 'long' })} para este mês, como pendentes?`))) return
    for (const e of fonte) await save({ descricao: e.descricao, categoria: e.categoria, valor: e.valor, data: `${mes}-${e.data.slice(8)}`, pago: false })
    notify('Despesas fixas copiadas.')
  }
  return (<>
    <PageHead title="Financeiro" sub="Receitas e contas do mês">
      <button className="btn btn-ghost" onClick={copiar}><Copy size={15} />Copiar fixas do mês anterior</button>
      <button className="btn btn-primary" onClick={() => setN({ descricao: '', categoria: 'Fixa', valor: '', data: `${mes}-${hoje.slice(8)}`, pago: true })}><Plus size={16} />Nova despesa</button></PageHead>
    <input type="month" className="input !w-auto mb-4" value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5"><Stat label="Receita" value={brl(r)} accent="text-emerald-700" /><Stat label="Despesas" value={brl(d)} accent="text-rose-700" /><Stat label="A pagar" value={brl(pend)} hint="contas pendentes" accent={pend > 0 ? 'text-amber-700' : 'text-ink'} /><Stat label="Resultado" value={brl(l)} accent={l >= 0 ? 'text-ink' : 'text-rose-700'} /></div>
    <div className="flex gap-1.5 mb-3" role="group" aria-label="Filtro">{[['todas', 'Todas'], ['pendentes', 'A pagar'], ['pagas', 'Pagas']].map(([k, l]) => <button key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)} className={`btn !py-1.5 ${filtro === k ? 'btn-primary' : 'btn-ghost'}`}>{l}</button>)}</div>
    {vis.length === 0 ? <div className="card"><Empty>Nenhuma despesa {filtro === 'todas' ? 'neste mês' : 'com esse filtro'}.</Empty></div> : <div className="card divide-y divide-line">{vis.map((e) => { const atrasada = e.pago === false && e.data < hoje; return (<div key={e.id} className="px-4 py-3 flex items-center gap-3"><button className="flex-1 min-w-0 text-left" onClick={() => setN(e)}><b className="block truncate">{e.descricao}</b><span className="text-xs text-slate-500">{e.categoria} · vence {new Date(e.data + 'T12:00').toLocaleDateString('pt-BR')}</span></button><b>{brl(e.valor)}</b>
      {e.pago === false ? <button className={`btn !py-1.5 ${atrasada ? 'btn-danger' : 'btn-gold'}`} onClick={() => save({ ...e, pago: true })}>{atrasada ? 'Atrasada · pagar' : 'Marcar paga'}</button> : <span className="chip bg-emerald-100 text-emerald-800">paga</span>}</div>) })}</div>}
    {n && <Modal title="Despesa" onClose={() => setN(null)}><form onSubmit={async (e) => { e.preventDefault(); await save({ ...n, valor: Number(n.valor) }); setN(null) }}>
      <Field label="Descrição"><input className="input" required value={n.descricao} onChange={(e) => setN({ ...n, descricao: e.target.value })} /></Field>
      <div className="grid grid-cols-3 gap-3"><Field label="Categoria"><select className="input" value={n.categoria} onChange={(e) => setN({ ...n, categoria: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Valor"><input className="input" required type="number" step="0.01" min="0.01" value={n.valor} onChange={(e) => setN({ ...n, valor: e.target.value })} /></Field>
        <Field label="Vencimento"><input className="input" required type="date" value={n.data} onChange={(e) => setN({ ...n, data: e.target.value })} /></Field></div>
      <label className="flex items-center gap-2 text-sm mb-4"><input type="checkbox" checked={n.pago !== false} onChange={(e) => setN({ ...n, pago: e.target.checked })} />Já foi paga</label>
      <div className="flex justify-between">{n.id ? <button type="button" className="btn btn-danger" onClick={async () => { if (await ask('Remover despesa?')) { await remove(n.id); setN(null) } }}>Remover</button> : <span />}<button className="btn btn-primary">Salvar</button></div></form></Modal>}
  </>)
}
