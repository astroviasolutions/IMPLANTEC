import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTable } from '../lib/db'
import { ask } from '../lib/dialog'
import { Modal, Field, PageHead, Empty } from '../components/ui'
import { brl, ymd } from '../lib/util'
export default function Comissoes() {
  const { rows: pay } = useTable('payments'), { rows: dn } = useTable('dentists'), { rows: cp, save, remove } = useTable('commission_payments')
  const [mes, setMes] = useState(ymd(new Date()).slice(0, 7)), [n, setN] = useState(null)
  const m = pay.filter((p) => ymd(new Date(p.data)).startsWith(mes)), pm = cp.filter((c) => (c.data || '').startsWith(mes))
  const linhas = dn.map((d) => { const bruto = m.filter((p) => p.dentist_id === d.id).reduce((s, p) => s + Number(p.valor), 0), com = bruto * (d.comissao_pct / 100), pago = pm.filter((c) => c.dentist_id === d.id).reduce((s, c) => s + Number(c.valor), 0); return { d, bruto, com, pago, saldo: com - pago } })
  const tot = linhas.reduce((s, l) => s + l.saldo, 0)
  return (<>
    <PageHead title="Comissões" sub="Calculadas sobre o que foi efetivamente recebido" />
    <input type="month" className="input !w-auto mb-4" value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês" />
    {dn.length === 0 ? <div className="card"><Empty>Cadastre profissionais em Config.</Empty></div> : <div className="card overflow-x-auto mb-5"><table className="w-full text-sm"><thead><tr className="text-left text-xs uppercase text-slate-500"><th className="p-3">Profissional</th><th className="p-3 text-right">Recebido</th><th className="p-3 text-right">%</th><th className="p-3 text-right">Comissão</th><th className="p-3 text-right">Já pago</th><th className="p-3 text-right">A pagar</th><th className="p-3" /></tr></thead>
      <tbody className="divide-y divide-line">{linhas.map(({ d, bruto, com, pago, saldo }) => <tr key={d.id}><td className="p-3 font-semibold whitespace-nowrap"><span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: d.cor }} />{d.nome}</td><td className="p-3 text-right">{brl(bruto)}</td><td className="p-3 text-right">{d.comissao_pct}%</td><td className="p-3 text-right">{brl(com)}</td><td className="p-3 text-right">{brl(pago)}</td><td className="p-3 text-right font-bold">{brl(saldo)}</td>
        <td className="p-3 text-right whitespace-nowrap"><button className="btn btn-gold !py-1.5" disabled={saldo <= 0.005} onClick={() => setN({ dentist_id: d.id, tipo: 'pagamento', valor: saldo.toFixed(2), data: ymd(new Date()), obs: '' })}>Pagar</button> <button className="btn btn-ghost !py-1.5" onClick={() => setN({ dentist_id: d.id, tipo: 'vale', valor: '', data: ymd(new Date()), obs: '' })}>Vale</button></td></tr>)}</tbody>
      <tfoot><tr className="border-t-2 border-ink"><td className="p-3 font-bold" colSpan={5}>Total a pagar</td><td className="p-3 text-right font-extrabold">{brl(tot)}</td><td /></tr></tfoot></table></div>}
    <h2 className="font-bold mb-2">Pagamentos e vales do mês</h2>
    {pm.length === 0 ? <div className="card"><Empty>Nenhum pagamento registrado neste mês.</Empty></div> : <div className="card divide-y divide-line">{pm.sort((a, b) => b.data.localeCompare(a.data)).map((c) => <div key={c.id} className="px-4 py-3 flex items-center gap-3"><span className="flex-1"><b>{dn.find((d) => d.id === c.dentist_id)?.nome}</b><span className="block text-xs text-slate-500">{c.tipo === 'vale' ? 'Vale / adiantamento' : 'Pagamento'} · {new Date(c.data + 'T12:00').toLocaleDateString('pt-BR')}{c.obs ? ' · ' + c.obs : ''}</span></span><b>{brl(c.valor)}</b><button aria-label="Excluir pagamento" onClick={async () => (await ask('Excluir este pagamento? O saldo do profissional volta a aparecer como a pagar.')) && remove(c.id)}><Trash2 size={15} className="text-rose-700" /></button></div>)}</div>}
    <p className="text-xs text-slate-500 mt-3">Não desconta custo de laboratório ou material. Se a clínica abate esses custos antes de comissionar, me avise para ajustar a regra.</p>
    {n && <Modal title={n.tipo === 'vale' ? 'Registrar vale' : 'Registrar pagamento'} onClose={() => setN(null)}><form onSubmit={async (e) => { e.preventDefault(); await save({ ...n, valor: Number(n.valor) }); setN(null) }}>
      <p className="text-sm font-semibold mb-3">{dn.find((d) => d.id === n.dentist_id)?.nome}</p>
      <div className="grid grid-cols-2 gap-3"><Field label="Valor (R$)"><input className="input" required type="number" step="0.01" min="0.01" value={n.valor} onChange={(e) => setN({ ...n, valor: e.target.value })} /></Field><Field label="Data"><input className="input" required type="date" value={n.data} onChange={(e) => setN({ ...n, data: e.target.value })} /></Field></div>
      <Field label="Observação"><input className="input" value={n.obs} onChange={(e) => setN({ ...n, obs: e.target.value })} /></Field><button className="btn btn-primary w-full">Registrar</button></form></Modal>}
  </>)
}
