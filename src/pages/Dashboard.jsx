import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { useTable } from '../lib/db'
import { useClinica } from '../lib/settings'
import { PageHead, Stat } from '../components/ui'
import { brl, hm, ymd, STATUS } from '../lib/util'
const ROTEIRO = [
  ['/', 'Agende como paciente', 'Abra o site público e marque uma consulta.'],
  ['/app/agenda', 'Confirme na agenda', 'A solicitação chega marcada como "site". Toque em Confirmar.'],
  ['/app/agenda', 'Atenda e cobre', 'Iniciar → Concluir → Cobrar, com desconto e forma de pagamento.'],
  ['/app/pacientes', 'Abra a ficha', 'Anamnese, odontograma, evolução clínica e termo assinado.'],
  ['/app/orcamentos', 'Monte um orçamento', 'Adicione procedimentos por dente e envie pelo WhatsApp.'],
  ['/app/caixa', 'Feche o caixa', 'Conte o dinheiro da gaveta e veja a diferença.'],
  ['/app/relatorios', 'Veja os relatórios', 'Receita, faltas, procedimentos e saldo a receber.'],
  ['/app/config', 'Ajuste as regras', 'Horários, bloqueios, mensagens e meta do mês.'],
]
const lerTour = () => { try { return JSON.parse(localStorage.getItem('implantec_tour') || '{}') } catch { return {} } }
export default function Dashboard() {
  const { cfg } = useClinica(), { rows: est } = useTable('stock_items'), { rows: ap } = useTable('appointments'), { rows: pay } = useTable('payments'), { rows: pt } = useTable('patients'), { rows: bud } = useTable('budgets'), { rows: sv } = useTable('services'), { rows: dn } = useTable('dentists'), { rows: exp } = useTable('expenses')
  const [tour, setTour] = useState(lerTour), gravaTour = (t) => { setTour(t); try { localStorage.setItem('implantec_tour', JSON.stringify(t)) } catch {} }
  const hoje = ymd(new Date()), mes = hoje.slice(0, 7), dia = new Date().getDate(), diasMes = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()
  const d = useMemo(() => {
    const doDia = ap.filter((a) => ymd(new Date(a.inicio)) === hoje && a.status !== 'cancelado').sort((a, b) => a.inicio.localeCompare(b.inicio))
    const soma = (ini, fim) => pay.filter((p) => { const k = ymd(new Date(p.data)); return k >= ini && k <= fim }).reduce((s, p) => s + Number(p.valor), 0)
    const rec = soma(`${mes}-01`, hoje), ant = new Date(); ant.setMonth(ant.getMonth() - 1, 1); const am = ymd(ant).slice(0, 7), recAnt = soma(`${am}-01`, `${am}-${String(Math.min(dia, 28 + (new Date(ant.getFullYear(), ant.getMonth() + 1, 0).getDate() - 28))).padStart(2, '0')}`)
    const abertos = bud.filter((b) => b.status === 'aberto'), pend = abertos.reduce((s, b) => s + b.itens.reduce((x, i) => x + i.qtd * i.valor, 0) - (b.desconto || 0), 0)
    const baixos = est.filter((e) => e.qtd <= e.minimo).length, aniv = pt.filter((p) => p.nascimento?.slice(5, 7) === hoje.slice(5, 7)).length
    const atrasadas = exp.filter((e) => e.pago === false && e.data < hoje).length
    return { baixos, aniv, atrasadas, doDia, rec, recAnt, abertos: abertos.length, pend, novos: ap.filter((a) => a.origem === 'site' && a.status === 'agendado') }
  }, [ap, pay, bud, est, pt, exp, hoje, mes, dia])
  const nome = (a) => pt.find((p) => p.id === a.patient_id)?.nome || a.nome_externo || '—'
  const delta = d.recAnt > 0 ? Math.round(((d.rec - d.recAnt) / d.recAnt) * 100) : null
  const meta = Number(cfg.meta_mensal) || 0, esperado = meta * (dia / diasMes), pctMeta = meta ? Math.min(100, (d.rec / meta) * 100) : 0
  const feitos = Object.keys(tour).filter((k) => tour[k]).length
  return (<>
    <PageHead title="Painel" sub={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })} />
    {!tour.__oculto && <section className="card p-4 md:p-5 mb-5 border-gold" aria-label="Roteiro de teste">
      <div className="flex items-start justify-between gap-3 mb-3"><div><h2 className="font-bold">Roteiro para testar o sistema</h2><p className="text-sm text-slate-500">Percorra em 5 minutos o dia a dia da clínica. {feitos}/{ROTEIRO.length} feitos.</p></div><button className="p-1.5 -m-1.5 rounded-lg hover:bg-slate-100" aria-label="Ocultar roteiro" onClick={() => gravaTour({ ...tour, __oculto: true })}><X size={18} /></button></div>
      <ol className="grid sm:grid-cols-2 gap-2">{ROTEIRO.map(([to, t, sub], i) => <li key={t} className="flex items-start gap-2.5"><button aria-pressed={!!tour[i]} aria-label={`Marcar "${t}" como feito`} onClick={() => gravaTour({ ...tour, [i]: !tour[i] })} className={`mt-0.5 w-5 h-5 rounded-md border grid place-items-center shrink-0 ${tour[i] ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-line'}`}>{tour[i] && <Check size={13} />}</button><Link to={to} className="block min-w-0"><b className="text-sm">{t}</b><span className="block text-xs text-slate-500">{sub}</span></Link></li>)}</ol></section>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      <Stat label="Consultas hoje" value={d.doDia.length} />
      <Stat label="Recebido no mês" value={brl(d.rec)} accent="text-emerald-700" hint={delta === null ? undefined : `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% vs. mesmo período do mês passado`} />
      <Stat label="Orçamentos abertos" value={d.abertos} hint={brl(d.pend) + ' em aberto'} />
      <Stat label="Pacientes" value={pt.length} />
    </div>
    {meta > 0 && <div className="card p-4 mb-4"><div className="flex justify-between text-sm mb-2"><b>Meta do mês: {brl(meta)}</b><span className="tabular-nums">{Math.round(pctMeta)}%</span></div>
      <div className="relative h-3 rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(pctMeta)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da meta"><div className="h-3 rounded-full" style={{ width: `${pctMeta}%`, background: d.rec >= esperado ? '#059669' : 'var(--color-gold)' }} /><div className="absolute -top-1 -bottom-1 w-0.5 bg-ink" style={{ left: `${Math.min(100, (esperado / meta) * 100)}%` }} title="Ritmo esperado para hoje" /></div>
      <p className="text-xs text-slate-500 mt-2">A linha escura é o ritmo esperado para hoje ({brl(esperado)}). {d.rec >= esperado ? 'Você está no ritmo.' : `Faltam ${brl(esperado - d.rec)} para alcançar o ritmo.`}</p></div>}
    <div className="flex flex-wrap gap-2 mb-4">
      {cfg.estoque_alerta && d.baixos > 0 && <Link to="/app/estoque" className="chip !text-sm !px-3 !py-1.5 bg-rose-100 text-rose-800">{d.baixos} item(ns) de estoque no mínimo</Link>}
      {d.atrasadas > 0 && <Link to="/app/financeiro" className="chip !text-sm !px-3 !py-1.5 bg-rose-100 text-rose-800">{d.atrasadas} conta(s) atrasada(s)</Link>}
      {d.aniv > 0 && <Link to="/app/retornos" className="chip !text-sm !px-3 !py-1.5 bg-amber-100 text-amber-900">{d.aniv} aniversariante(s) no mês</Link>}
      <Link to="/tv" className="chip !text-sm !px-3 !py-1.5 bg-slate-200 text-slate-800">Abrir TV da recepção ↗</Link>
    </div>
    {d.novos.length > 0 && <div className="card p-4 mb-4 border-gold"><b>{d.novos.length} solicitação(ões) do site aguardando confirmação</b> <Link to="/app/agenda" className="text-brand font-semibold text-sm ml-2">Abrir agenda →</Link></div>}
    <div className="card p-5">
      <h2 className="font-bold mb-3">Agenda de hoje</h2>
      {d.doDia.length === 0 ? <p className="text-sm text-slate-500">Nenhuma consulta hoje. <Link className="text-brand font-semibold" to="/app/agenda">Abrir agenda</Link></p> : <ul className="divide-y divide-line">{d.doDia.map((a) => (
        <li key={a.id} className="py-2.5 flex items-center gap-3"><span className="font-extrabold w-14">{hm(new Date(a.inicio))}</span><span className="w-1 h-8 rounded" style={{ background: dn.find((x) => x.id === a.dentist_id)?.cor }} />
          <span className="flex-1 min-w-0"><b className="block truncate">{nome(a)}</b><span className="text-xs text-slate-500">{sv.find((s) => s.id === a.service_id)?.nome} · {dn.find((x) => x.id === a.dentist_id)?.nome}</span></span>
          <span className={`chip ${STATUS[a.status][1]}`}>{STATUS[a.status][0]}</span></li>))}</ul>}
    </div></>)
}
