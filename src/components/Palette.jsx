import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, User, CornerDownLeft } from 'lucide-react'
import { useTable } from '../lib/db'
import { digits } from '../lib/util'
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export default function Palette({ items, onClose }) {
  const { rows: pt } = useTable('patients'), nav = useNavigate(), [q, setQ] = useState(''), [i, setI] = useState(0), ref = useRef()
  useEffect(() => ref.current?.focus(), [])
  const res = useMemo(() => {
    const t = norm(q.trim()), d = digits(q)
    const pages = items.filter(([, l]) => !t || norm(l).includes(t)).map(([to, l, I]) => ({ k: to, label: l, sub: 'Ir para', I, go: () => nav(to) }))
    const pats = t ? pt.filter((p) => norm(p.nome).includes(t) || (d.length > 2 && digits(p.whatsapp).includes(d))).slice(0, 6).map((p) => ({ k: p.id, label: p.nome, sub: p.whatsapp || 'Paciente', I: User, go: () => nav('/app/pacientes', { state: { abrir: p.id } }) })) : []
    return [...pats, ...pages].slice(0, 9)
  }, [q, pt, items])
  const run = (r) => { r.go(); onClose() }
  const key = (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(res.length - 1, x + 1)) } else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) } else if (e.key === 'Enter' && res[i]) { run(res[i]) } else if (e.key === 'Escape') onClose() }
  return (<div className="fixed inset-0 z-[55] bg-ink/50 backdrop-blur-sm flex items-start justify-center p-4 pt-[12vh]" onClick={onClose} role="dialog" aria-modal="true" aria-label="Busca">
    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden rise" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-2 px-4 border-b border-line"><Search size={18} className="text-slate-400" /><input ref={ref} className="flex-1 py-3.5 outline-none text-base" placeholder="Buscar paciente, telefone ou tela…" value={q} onChange={(e) => { setQ(e.target.value); setI(0) }} onKeyDown={key} aria-label="Buscar" /></div>
      <ul className="max-h-[50vh] overflow-y-auto p-1.5">{res.length === 0 && <li className="p-4 text-sm text-slate-500">Nada encontrado. Tente parte do nome ou o telefone.</li>}
        {res.map((r, n) => <li key={r.k + n}><button onClick={() => run(r)} onMouseEnter={() => setI(n)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left ${n === i ? 'bg-slate-100' : ''}`}><r.I size={17} className="text-slate-500" /><span className="flex-1"><b className="text-sm">{r.label}</b><span className="block text-xs text-slate-500">{r.sub}</span></span>{n === i && <CornerDownLeft size={14} className="text-slate-400" />}</button></li>)}</ul>
      <div className="px-4 py-2 border-t border-line text-[11px] text-slate-500 hidden sm:block">↑ ↓ para escolher · Enter abre · Esc fecha · Atalho: Ctrl+K</div>
    </div></div>)
}
