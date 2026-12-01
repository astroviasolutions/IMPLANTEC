import { ask, notify } from '../lib/dialog'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, MessageCircle, Ban, Star, Banknote, Clock } from 'lucide-react'
import { useTable } from '../lib/db'
import { Modal, Field, PageHead, Empty } from '../components/ui'
import Cobrar from '../components/Cobrar'
import { hm, ymd, mkDate, STATUS, waLink, fmtDia } from '../lib/util'
import { useClinica, fill } from '../lib/settings'

export default function Agenda() {
  const { rows: ap, save, remove } = useTable('appointments'), { rows: pt, save: savePt } = useTable('patients'), { rows: sv } = useTable('services'), { rows: dn } = useTable('dentists')
  const { rows: bl, save: saveBl, remove: rmBl } = useTable('blocks'), { rows: wl, save: saveWl, remove: rmWl } = useTable('waitlist'), { rows: pays } = useTable('payments')
  const { cfg } = useClinica(), [modo, setModo] = useState('dia'), [dia, setDia] = useState(ymd(new Date())), [fDent, setFDent] = useState(''), [edit, setEdit] = useState(null)
  const [cobra, setCobra] = useState(null), [bloq, setBloq] = useState(null), [espera, setEspera] = useState(null)
  const PROX = { agendado: ['confirmado', 'Confirmar'], confirmado: ['em_atendimento', 'Iniciar'], em_atendimento: ['concluido', 'Concluir'] }
  const mover = (n) => { const d = new Date(dia + 'T12:00'); d.setDate(d.getDate() + n * (modo === 'semana' ? 7 : 1)); setDia(ymd(d)) }
  const semana = useMemo(() => { const d = new Date(dia + 'T12:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return ymd(x) }) }, [dia])
  const doDia = (d) => [...ap.filter((a) => ymd(new Date(a.inicio)) === d && (!fDent || a.dentist_id === fDent)).map((a) => ({ ...a, tipo: 'consulta' })),
    ...bl.filter((b) => ymd(new Date(b.inicio)) === d && (!fDent || !b.dentist_id || b.dentist_id === fDent)).map((b) => ({ ...b, tipo: 'bloqueio' }))].sort((a, b) => a.inicio.localeCompare(b.inicio))
  const lista = useMemo(() => doDia(dia), [ap, bl, dia, fDent])
  const info = (a) => { const p = pt.find((x) => x.id === a.patient_id); return { nome: p?.nome || a.nome_externo || '—', tel: p?.whatsapp || a.whatsapp_externo } }
  const novo = (extra = {}) => setEdit({ dia, hora: '09:00', dentist_id: fDent || dn[0]?.id, service_id: sv[0]?.id, status: 'agendado', patient_id: '', nome_externo: '', whatsapp_externo: '', ...extra })
  const abrir = (a) => setEdit({ ...a, dia: ymd(new Date(a.inicio)), hora: hm(new Date(a.inicio)) })
  const temPag = (a) => pays.some((p) => p.appointment_id === a.id)

  const salvar = async (e) => {
    e.preventDefault()
    const s = sv.find((x) => x.id === edit.service_id), ini = mkDate(edit.dia, edit.hora), fim = new Date(ini.getTime() + (s?.duracao_min || 30) * 60000)
    const choque = ap.find((a) => a.id !== edit.id && a.dentist_id === edit.dentist_id && !['cancelado', 'faltou'].includes(a.status) && ini < new Date(a.fim) && fim > new Date(a.inicio))
    const bloqueado = bl.find((b) => (!b.dentist_id || b.dentist_id === edit.dentist_id) && ini < new Date(b.fim) && fim > new Date(b.inicio))
    if (choque && !(await ask('Esse profissional já tem consulta nesse horário. Agendar mesmo assim?'))) return
    if (bloqueado && !(await ask(`Esse horário está bloqueado${bloqueado.motivo ? ` (${bloqueado.motivo})` : ''}. Agendar mesmo assim?`))) return
    let patient_id = edit.patient_id || null
    if (!patient_id && edit.nome_externo && edit.converter) { const p = await savePt({ nome: edit.nome_externo, whatsapp: edit.whatsapp_externo, anamnese: {}, odontograma: {} }); patient_id = p.id }
    const { dia: _d, hora: _h, converter: _c, esperaId, ...row } = edit
    await save({ ...row, patient_id, inicio: ini.toISOString(), fim: fim.toISOString() }); if (esperaId) await rmWl(esperaId); setEdit(null)
  }
  const salvarBloqueio = async (e) => {
    e.preventDefault(); const ini = mkDate(bloq.dia, bloq.ini), fim = mkDate(bloq.dia, bloq.fim)
    if (fim <= ini) return notify('O horário final precisa ser depois do inicial.')
    const { dia: _d, ini: _i, fim: _f, ...row } = bloq
    await saveBl({ ...row, inicio: ini.toISOString(), fim: fim.toISOString() }); setBloq(null); notify('Horário bloqueado.')
  }
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value })
  return (<>
    <PageHead title="Agenda" sub={fmtDia(dia + 'T12:00')}>
      <div className="flex rounded-xl border border-line overflow-hidden bg-white" role="group" aria-label="Visão">{[['dia', 'Dia'], ['semana', 'Semana']].map(([k, l]) => <button key={k} aria-pressed={modo === k} onClick={() => setModo(k)} className={`px-3 py-2 text-sm font-semibold ${modo === k ? 'bg-ink text-white' : ''}`}>{l}</button>)}</div>
      <button className="btn btn-ghost" onClick={() => setBloq({ dentist_id: fDent, dia, ini: '12:00', fim: '13:00', motivo: '' })}><Ban size={16} />Bloquear</button>
      <button className="btn btn-primary" onClick={() => novo()}><Plus size={16} />Nova consulta</button>
    </PageHead>
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <button className="btn btn-ghost !p-2" onClick={() => mover(-1)} aria-label="Dia anterior"><ChevronLeft size={18} /></button>
      <input type="date" className="input !w-auto" value={dia} onChange={(e) => setDia(e.target.value)} aria-label="Data" />
      <button className="btn btn-ghost !p-2" onClick={() => mover(1)} aria-label="Próximo dia"><ChevronRight size={18} /></button>
      <button className="btn btn-ghost" onClick={() => setDia(ymd(new Date()))}>Hoje</button>
      <select className="input !w-auto" value={fDent} onChange={(e) => setFDent(e.target.value)} aria-label="Profissional"><option value="">Todos os profissionais</option>{dn.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}</select>
    </div>
    {modo === 'semana' && <div className="grid grid-cols-2 md:grid-cols-7 gap-2">{semana.map((dd) => { const l = doDia(dd).filter((a) => a.status !== 'cancelado'); return (
      <div key={dd} className={`card p-2 min-h-[120px] ${dd === ymd(new Date()) ? 'border-brand' : ''}`}><button className="w-full text-left text-xs font-bold uppercase text-slate-500 mb-1.5" onClick={() => { setDia(dd); setModo('dia') }}>{new Date(dd + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' })} <span className="chip bg-slate-100 text-slate-600 ml-1">{l.length}</span></button>
        {l.map((a) => a.tipo === 'bloqueio'
          ? <div key={a.id} className="text-xs rounded-md px-1.5 py-1 mb-1 bg-slate-200 text-slate-600 truncate">⛔ {hm(new Date(a.inicio))} {a.motivo || 'bloqueado'}</div>
          : <button key={a.id} onClick={() => abrir(a)} className="block w-full text-left text-xs rounded-md px-1.5 py-1 mb-1 text-white truncate" style={{ background: dn.find((x) => x.id === a.dentist_id)?.cor }}>{hm(new Date(a.inicio))} {info(a).nome.split(' ')[0]}</button>)}</div>) })}</div>}
    {modo === 'dia' && (lista.length === 0 ? <div className="card"><Empty>Sem consultas neste dia. Toque em "Nova consulta" para agendar.</Empty></div> : (
      <div className="grid gap-2">{lista.map((a) => {
        if (a.tipo === 'bloqueio') return (<div key={a.id} className="card p-3.5 flex items-center gap-3 bg-slate-50 border-dashed"><div className="w-14 text-center"><div className="font-extrabold">{hm(new Date(a.inicio))}</div><div className="text-[11px] text-slate-500">{hm(new Date(a.fim))}</div></div><Ban size={18} className="text-slate-400" /><span className="flex-1"><b>Horário bloqueado</b><span className="block text-xs text-slate-500">{a.motivo || 'Sem motivo'} · {a.dentist_id ? dn.find((d) => d.id === a.dentist_id)?.nome : 'Todos os profissionais'}</span></span><button className="text-xs text-rose-700 underline" onClick={async () => (await ask('Remover este bloqueio?')) && rmBl(a.id)}>remover</button></div>)
        const i = info(a), d = dn.find((x) => x.id === a.dentist_id), s = sv.find((x) => x.id === a.service_id); return (
        <div key={a.id} className="card p-3.5 flex items-center gap-x-3 gap-y-2 flex-wrap rise">
          <div className="w-14 text-center"><div className="font-extrabold">{hm(new Date(a.inicio))}</div><div className="text-[11px] text-slate-500">{hm(new Date(a.fim))}</div></div>
          <div className="w-1.5 self-stretch rounded" style={{ background: d?.cor }} />
          <button className="flex-1 min-w-[140px] text-left" onClick={() => abrir(a)}><b className="block truncate">{i.nome} {a.origem === 'site' && <span className="chip bg-gold/25 text-amber-900 ml-1">site</span>}</b><span className="text-xs text-slate-500">{s?.nome} · {d?.nome}</span></button>
          <span className={`chip ${STATUS[a.status][1]}`}>{STATUS[a.status][0]}</span>
          <div className="flex items-center gap-1.5 ml-auto">
            {PROX[a.status] && <button className="btn btn-ghost !py-1.5 !px-2.5 text-xs" onClick={() => save({ ...a, status: PROX[a.status][0] })}>{PROX[a.status][1]}</button>}
            {['em_atendimento', 'concluido'].includes(a.status) && !temPag(a) && <button className="btn btn-gold !py-1.5 !px-2.5 text-xs" onClick={() => setCobra(a)}><Banknote size={14} />Cobrar</button>}
            {a.status === 'concluido' && i.tel && <a className="btn btn-ghost !p-2" aria-label="Pedir avaliação" title="Pedir avaliação" target="_blank" rel="noreferrer" href={waLink(i.tel, fill(cfg.msg_avaliacao, { nome: i.nome.split(' ')[0], clinica: cfg.nome, link: cfg.link_avaliacao }))}><Star size={16} /></a>}
            {i.tel && <a className="btn btn-ghost !p-2" aria-label="Chamar no WhatsApp" title="Confirmar pelo WhatsApp" target="_blank" rel="noreferrer" href={waLink(i.tel, fill(cfg.msg_confirma, { nome: i.nome.split(' ')[0], procedimento: s?.nome, clinica: cfg.nome, data: fmtDia(a.inicio), hora: hm(new Date(a.inicio)) }))}><MessageCircle size={18} /></a>}
          </div>
        </div>) })}</div>))}

    <section className="mt-8"><div className="flex items-center justify-between mb-2"><h2 className="font-bold flex items-center gap-2"><Clock size={17} />Lista de espera <span className="chip bg-slate-100 text-slate-700">{wl.length}</span></h2><button className="btn btn-ghost !py-1.5" onClick={() => setEspera({ nome: '', whatsapp: '', service_id: sv[0]?.id, obs: '' })}><Plus size={14} />Adicionar</button></div>
      {wl.length === 0 ? <p className="text-sm text-slate-500">Ninguém na lista. Anote aqui quem quer um horário mais cedo, para chamar quando surgir uma vaga.</p> :
        <div className="card divide-y divide-line">{wl.map((w) => <div key={w.id} className="px-4 py-3 flex items-center gap-2 flex-wrap"><span className="flex-1 min-w-[140px]"><b>{w.nome}</b><span className="block text-xs text-slate-500">{sv.find((s) => s.id === w.service_id)?.nome}{w.obs ? ' · ' + w.obs : ''}</span></span>
          {w.whatsapp && <a className="btn btn-ghost !py-1.5" target="_blank" rel="noreferrer" href={waLink(w.whatsapp, `Olá, ${w.nome.split(' ')[0]}! Surgiu um horário na ${cfg.nome}. Ainda tem interesse?`)}><MessageCircle size={15} />Avisar</a>}
          <button className="btn btn-primary !py-1.5" onClick={() => novo({ nome_externo: w.nome, whatsapp_externo: w.whatsapp, service_id: w.service_id, esperaId: w.id })}>Agendar</button>
          <button className="text-xs text-rose-700 underline" onClick={async () => (await ask('Remover da lista de espera?')) && rmWl(w.id)}>remover</button></div>)}</div>}</section>

    {cobra && <Cobrar appointment={cobra} onClose={() => setCobra(null)} onDone={() => notify('Recebimento registrado.')} />}
    {espera && <Modal title="Lista de espera" onClose={() => setEspera(null)}><form onSubmit={async (e) => { e.preventDefault(); await saveWl({ ...espera, criado_em: new Date().toISOString() }); setEspera(null) }}>
      <div className="grid grid-cols-2 gap-3"><Field label="Nome"><input className="input" required value={espera.nome} onChange={(e) => setEspera({ ...espera, nome: e.target.value })} /></Field><Field label="WhatsApp"><input className="input" required inputMode="tel" value={espera.whatsapp} onChange={(e) => setEspera({ ...espera, whatsapp: e.target.value })} /></Field></div>
      <Field label="Procedimento"><select className="input" value={espera.service_id} onChange={(e) => setEspera({ ...espera, service_id: e.target.value })}>{sv.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></Field>
      <Field label="Preferência (opcional)"><input className="input" placeholder="Ex.: só de manhã" value={espera.obs} onChange={(e) => setEspera({ ...espera, obs: e.target.value })} /></Field><button className="btn btn-primary w-full">Adicionar à lista</button></form></Modal>}
    {bloq && <Modal title="Bloquear horário" onClose={() => setBloq(null)}><form onSubmit={salvarBloqueio}>
      <p className="text-xs text-slate-500 mb-3">Use para folga, curso, almoço fora do padrão ou manutenção. O site de agendamento deixa de oferecer esses horários.</p>
      <Field label="Quem"><select className="input" value={bloq.dentist_id} onChange={(e) => setBloq({ ...bloq, dentist_id: e.target.value })}><option value="">Todos os profissionais</option>{dn.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}</select></Field>
      <div className="grid grid-cols-3 gap-3"><Field label="Data"><input type="date" className="input" required value={bloq.dia} onChange={(e) => setBloq({ ...bloq, dia: e.target.value })} /></Field><Field label="De"><input type="time" className="input" required value={bloq.ini} onChange={(e) => setBloq({ ...bloq, ini: e.target.value })} /></Field><Field label="Até"><input type="time" className="input" required value={bloq.fim} onChange={(e) => setBloq({ ...bloq, fim: e.target.value })} /></Field></div>
      <Field label="Motivo"><input className="input" placeholder="Ex.: curso, folga" value={bloq.motivo} onChange={(e) => setBloq({ ...bloq, motivo: e.target.value })} /></Field><button className="btn btn-primary w-full">Bloquear</button></form></Modal>}
    {edit && <Modal title={edit.id ? 'Editar consulta' : 'Nova consulta'} onClose={() => setEdit(null)}>
      <form onSubmit={salvar}>
        <Field label="Paciente"><select className="input" value={edit.patient_id || ''} onChange={set('patient_id')}><option value="">— Pessoa avulsa (sem ficha) —</option>{[...pt].sort((a, b) => a.nome.localeCompare(b.nome)).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Field>
        {!edit.patient_id && <div className="grid grid-cols-2 gap-3"><Field label="Nome"><input className="input" required value={edit.nome_externo || ''} onChange={set('nome_externo')} /></Field><Field label="WhatsApp"><input className="input" required inputMode="tel" value={edit.whatsapp_externo || ''} onChange={set('whatsapp_externo')} /></Field>
          <label className="col-span-2 flex items-center gap-2 text-sm -mt-1 mb-3"><input type="checkbox" checked={!!edit.converter} onChange={(e) => setEdit({ ...edit, converter: e.target.checked })} />Criar ficha de paciente com esses dados</label></div>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Profissional"><select className="input" value={edit.dentist_id} onChange={set('dentist_id')}>{dn.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}</select></Field>
          <Field label="Procedimento"><select className="input" value={edit.service_id} onChange={set('service_id')}>{sv.map((s) => <option key={s.id} value={s.id}>{s.nome} ({s.duracao_min}min)</option>)}</select></Field>
          <Field label="Data"><input type="date" className="input" required value={edit.dia} onChange={set('dia')} /></Field>
          <Field label="Hora"><input type="time" step="900" className="input" required value={edit.hora} onChange={set('hora')} /></Field>
        </div>
        <Field label="Status"><select className="input" value={edit.status} onChange={set('status')}>{Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Observações"><textarea className="input" rows={2} value={edit.observacoes || ''} onChange={set('observacoes')} /></Field>
        <div className="flex gap-2 justify-between mt-2">
          {edit.id ? <button type="button" className="btn btn-danger" onClick={async () => { if (await ask('Excluir esta consulta?')) { await remove(edit.id); setEdit(null) } }}>Excluir</button> : <span />}
          <button className="btn btn-primary">Salvar</button>
        </div>
      </form></Modal>}
  </>)
}
