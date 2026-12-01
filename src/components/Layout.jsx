import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, CalendarDays, Users, FileText, Wallet, TrendingUp, Percent, Megaphone, Settings, LogOut, BarChart3, HeartHandshake, Boxes, Repeat, Search, Grid2x2, X, Tv } from 'lucide-react'
import Logo from './Logo'
import Palette from './Palette'
import { Modal } from './ui'
import { useAuth, DEMO, useTable } from '../lib/db'
const items = [
  ['/app', 'Painel', LayoutDashboard, true], ['/app/agenda', 'Agenda', CalendarDays], ['/app/pacientes', 'Pacientes', Users],
  ['/app/orcamentos', 'Orçamentos', FileText], ['/app/caixa', 'Caixa', Wallet], ['/app/financeiro', 'Financeiro', TrendingUp],
  ['/app/relatorios', 'Relatórios', BarChart3], ['/app/comissoes', 'Comissões', Percent], ['/app/retornos', 'Retornos', HeartHandshake], ['/app/estoque', 'Estoque', Boxes],
  ['/app/planos', 'Planos', Repeat], ['/app/avisos', 'Avisos', Megaphone], ['/app/config', 'Config', Settings], ['/tv', 'TV da recepção', Tv],
]
const MAIN = items.slice(0, 3).concat([items[4]])
const lerCiente = () => { try { return JSON.parse(localStorage.getItem('implantec_ciente') || '[]') } catch { return [] } }
export default function Layout() {
  const { logout } = useAuth(), nav = useNavigate(), [busca, setBusca] = useState(false), [mais, setMais] = useState(false), [ciente, setCiente] = useState(lerCiente)
  const { rows: avisos } = useTable('notices')
  useEffect(() => { const f = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBusca(true) } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [])
  const pop = avisos.find((a) => a.ativo && a.popup && !ciente.includes(a.id))
  const dar = (id) => { const n = [...ciente, id]; setCiente(n); try { localStorage.setItem('implantec_ciente', JSON.stringify(n)) } catch {} }
  const link = ({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${isActive ? 'bg-white/12 text-white' : 'text-white/65 hover:text-white hover:bg-white/8'}`
  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden md:flex md:w-60 shrink-0 flex-col bg-ink p-4 sticky top-0 h-dvh">
        <div className="px-1 py-3 mb-3"><Logo variant="light" size="sm" /></div>
        <button onClick={() => setBusca(true)} className="flex items-center gap-2 px-3 py-2 mb-3 rounded-xl bg-white/10 text-white/70 text-sm hover:bg-white/15"><Search size={16} />Buscar<kbd className="ml-auto text-[10px] border border-white/25 rounded px-1">Ctrl K</kbd></button>
        <nav className="flex flex-col gap-1 flex-1 overflow-y-auto">{items.map(([to, l, I, end]) => <NavLink key={to} to={to} end={end} className={link}><I size={18} />{l}</NavLink>)}</nav>
        <button onClick={async () => { await logout(); nav('/login') }} className="flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white"><LogOut size={18} />Sair</button>
      </aside>
      <main className="flex-1 min-w-0 pb-24 md:pb-8">
        {DEMO && <div className="bg-amber-100 text-amber-900 text-xs font-semibold text-center py-1.5 px-3">DEMONSTRAÇÃO — dados fictícios, salvos só neste navegador. Não digite dados reais de pacientes.</div>}
        <div className="md:hidden flex items-center justify-between px-4 pt-3"><Logo size="sm" className="!w-[96px]" /><button onClick={() => setBusca(true)} className="btn btn-ghost !p-2.5" aria-label="Buscar"><Search size={18} /></button></div>
        <div className="max-w-6xl mx-auto p-4 md:p-8"><Outlet /></div>
      </main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-ink flex px-1 pb-[env(safe-area-inset-bottom)] z-40" aria-label="Menu">
        {MAIN.map(([to, l, I, end]) => <NavLink key={to} to={to} end={end} onClick={() => setMais(false)} className={({ isActive }) => `flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${isActive ? 'text-gold' : 'text-white/60'}`}><I size={21} />{l}</NavLink>)}
        <button onClick={() => setMais(!mais)} aria-expanded={mais} className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${mais ? 'text-gold' : 'text-white/60'}`}>{mais ? <X size={21} /> : <Grid2x2 size={21} />}Mais</button>
      </nav>
      {mais && <div className="md:hidden fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom))] z-40 p-3" onClick={() => setMais(false)}><div className="bg-white rounded-2xl shadow-2xl border border-line p-3 grid grid-cols-3 gap-2 rise">{items.filter((x) => !MAIN.includes(x)).map(([to, l, I, end]) => <NavLink key={to} to={to} end={end} className="flex flex-col items-center gap-1 py-3 rounded-xl text-xs font-semibold text-ink hover:bg-slate-100 text-center"><I size={21} />{l}</NavLink>)}
        <button onClick={async () => { await logout(); nav('/login') }} className="flex flex-col items-center gap-1 py-3 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50"><LogOut size={21} />Sair</button></div></div>}
      {busca && <Palette items={items.filter(([to]) => to !== '/tv')} onClose={() => setBusca(false)} />}
      {pop && <Modal title="Aviso da gestão" onClose={() => dar(pop.id)}><b>{pop.titulo}</b><p className="text-sm text-slate-600 mt-1 mb-4 whitespace-pre-wrap">{pop.texto}</p><button className="btn btn-primary w-full" onClick={() => dar(pop.id)}>Ciente</button></Modal>}
    </div>
  )
}
