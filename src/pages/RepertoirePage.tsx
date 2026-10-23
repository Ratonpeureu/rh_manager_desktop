import { useEffect, useMemo, useState } from 'react';
import {
  Search, BookUser, Mail, Phone, MapPin, ChevronRight, X,
  Sparkles, Building2, IdCard, ExternalLink, Users,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { LoadingBlock } from '@/components/ui/Spinner';
import { getEmployes } from '@/lib/api_routes/emp_api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

type Emp = {
  id: string;
  nom?: string;
  prenom?: string;
  poste?: string;
  departement?: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  photo_b64?: string;
  actif?: boolean;
};

type FilterKey = 'Tous' | 'Actifs' | 'Inactifs';

export default function RepertoirePage() {
  const [list, setList] = useState<Emp[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<FilterKey>('Tous');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Emp | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getEmployes(false);
        setList(Array.isArray(data) ? data : []);
      } catch (e: any) {
        toast.error(e.message || 'Erreur');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const counts = useMemo(() => ({
    Tous: list.length,
    Actifs: list.filter((e) => e.actif).length,
    Inactifs: list.filter((e) => !e.actif).length,
  }), [list]);

  const filtered = useMemo(() => {
    const ql = q.toLowerCase().trim();
    return list.filter((e) => {
      if (filter === 'Actifs' && !e.actif) return false;
      if (filter === 'Inactifs' && e.actif) return false;
      if (!ql) return true;
      return ['nom', 'prenom', 'poste', 'departement', 'email', 'telephone', 'id'].some((k) =>
        ((e as any)[k] || '').toString().toLowerCase().includes(ql)
      );
    });
  }, [list, q, filter]);

  const groups = useMemo(() => {
    const g: Record<string, Emp[]> = {};
    for (const e of filtered) {
      const k = e.departement || 'Sans département';
      g[k] = g[k] || [];
      g[k].push(e);
    }
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  if (loading) {
    return <LoadingBlock />;
  }

  const total = filtered.length;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div
          className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div className="min-w-0">
            <div className="label-micro mb-3 flex items-center gap-2">
              <Sparkles className="h-3 w-3 text-accent-600" />
              Annuaire · Contacts
            </div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
              <em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y num">{total}</span>
                <span
                  className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                />
              </em>{' '}
              contact{total > 1 ? 's' : ''}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">
              Cherchez par nom, poste, département ou email · {groups.length} département{groups.length > 1 ? 's' : ''}
            </p>
          </div>

          {/* Filtres en pill bar */}
          <div className="inline-flex items-center bg-white border-2 border-ink-200 rounded-lg p-1 shadow-flat">
            {(['Tous', 'Actifs', 'Inactifs'] as FilterKey[]).map((f) => {
              const isActive = filter === f;
              const activeBg =
                f === 'Actifs'   ? 'linear-gradient(135deg, #34D399 0%, #059669 100%)'
                : f === 'Inactifs' ? 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)'
                : 'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)';
              const activeShadow =
                f === 'Actifs'   ? '0 4px 12px -2px rgba(16, 185, 129, 0.45)'
                : f === 'Inactifs' ? '0 4px 12px -2px rgba(239, 68, 68, 0.45)'
                : '0 1px 0 0 rgb(15 14 10 / 0.5)';
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={[
                    'inline-flex items-center gap-2 px-3 h-9 text-[12px] font-semibold rounded-md transition-all',
                    isActive ? 'text-white scale-[1.02]' : 'text-ink-700 hover:text-ink-900 hover:bg-ink-50',
                  ].join(' ')}
                  style={isActive ? { background: activeBg, boxShadow: activeShadow } : undefined}
                >
                  {f}
                  <span className={[
                    'tabular-nums font-mono text-[11px] px-1.5 py-0.5 rounded',
                    isActive ? 'bg-white/95 text-ink-900' : 'bg-ink-100 text-ink-600',
                  ].join(' ')}>
                    {counts[f]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ═══════ CONTENU ═══════ */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* ─── LISTE ─── */}
        <section className="lg:col-span-3 space-y-4 animate-slide-up">
          {/* Recherche */}
          <div className="panel p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input
                className="pl-9 pr-9 h-11 text-sm"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nom, poste, département, email, téléphone…"
              />
              {q && (
                <button
                  onClick={() => setQ('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Groupes */}
          {filtered.length === 0 ? (
            <div className="panel py-16 text-center">
              <div
                className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border-2 border-accent-300 shadow-raise mb-4"
                style={{ background: 'linear-gradient(135deg, #FFF8D6 0%, #FFFFFF 100%)' }}
              >
                <BookUser className="h-7 w-7 text-accent-600" />
              </div>
              <h3 className="font-display text-2xl text-ink-900 mb-2">Aucun contact</h3>
              <p className="text-sm text-ink-600 max-w-md mx-auto">
                {q ? 'Aucun contact ne correspond à votre recherche.' : 'Aucun employé dans cette catégorie.'}
              </p>
            </div>
          ) : (
            <div className="panel overflow-hidden">
              <div className="max-h-[720px] overflow-y-auto">
                {groups.map(([dept, emps], gi) => (
                  <div key={dept} className="animate-fade-in" style={{ animationDelay: `${gi * 40}ms` }}>
                    {/* Header de département — sticky */}
                    <div className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2.5 bg-ink-100/90 backdrop-blur-sm border-y-2 border-ink-200">
                      <div
                        className="h-7 w-7 rounded-md flex items-center justify-center text-ink-900 shadow-flat shrink-0"
                        style={{
                          background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                          boxShadow: 'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                        }}
                      >
                        <Building2 className="h-3.5 w-3.5" strokeWidth={2.4} />
                      </div>
                      <h2 className="font-display text-base text-ink-900 leading-none flex-1 truncate">{dept}</h2>
                      <span className="tag-accent">{emps.length}</span>
                    </div>

                    {/* Items */}
                    <ul>
                      {emps.map((e, i) => {
                        const isSel = selected?.id === e.id;
                        return (
                          <li key={e.id}>
                            <button
                              onClick={() => setSelected(e)}
                              className={[
                                'relative w-full flex items-center gap-3 px-4 py-3 text-left transition-all',
                                'border-b border-ink-150 last:border-b-0 group',
                                isSel ? 'bg-accent-50' : 'hover:bg-accent-50/60',
                              ].join(' ')}
                              style={{ animationDelay: `${i * 15}ms` }}
                            >
                              {/* Trait latéral jaune si sélectionné */}
                              <span
                                className={[
                                  'absolute left-0 top-2 bottom-2 w-[3px] rounded-r transition-opacity',
                                  isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                                ].join(' ')}
                                style={{ background: 'linear-gradient(180deg, #F5C518 0%, #B88800 100%)' }}
                                aria-hidden
                              />

                              <Avatar emp={e} />
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-ink-900 truncate">
                                  {e.prenom} {e.nom}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[11px] text-ink-600 truncate">
                                    {e.poste || '—'}
                                  </span>
                                  {e.email && (
                                    <>
                                      <span className="text-ink-300">·</span>
                                      <span className="text-[10px] font-mono text-ink-500 truncate">
                                        {e.email}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              {!e.actif && (
                                <span className="tag" style={{ background: '#F4F2E6', color: '#6A6657' }}>
                                  Inactif
                                </span>
                              )}

                              <div
                                className={[
                                  'h-7 w-7 rounded-md flex items-center justify-center shrink-0 transition-all',
                                  isSel
                                    ? 'bg-accent-400 border border-accent-600 shadow-raise'
                                    : 'bg-white border border-ink-200 group-hover:bg-accent-100 group-hover:border-accent-400',
                                ].join(' ')}
                              >
                                <ChevronRight
                                  className={[
                                    'h-3.5 w-3.5 transition-transform',
                                    isSel ? 'text-ink-900 translate-x-0.5' : 'text-ink-500 group-hover:translate-x-0.5',
                                  ].join(' ')}
                                  strokeWidth={2.4}
                                />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t-2 border-ink-200 bg-ink-100/70 flex items-center justify-between">
                <span className="label-micro flex items-center gap-1.5">
                  <Users className="h-3 w-3" />
                  <span className="font-mono text-ink-900 normal-case tracking-normal">{total}</span> contact{total > 1 ? 's' : ''}
                </span>
                {(q || filter !== 'Tous') && (
                  <button
                    onClick={() => { setQ(''); setFilter('Tous'); }}
                    className="text-[11px] font-semibold text-ink-700 hover:text-ink-900
                               underline-offset-4 decoration-accent-500 decoration-2 hover:underline transition-colors"
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* ─── FICHE ─── */}
        <aside className="lg:col-span-2">
          <div className="lg:sticky lg:top-6">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shadow-raise"
                style={{
                  background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                  boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                }}
              >
                <IdCard className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <div>
                <div className="label-micro">Détail</div>
                <div className="font-display text-xl text-ink-900 leading-tight">Fiche contact</div>
              </div>
            </div>

            {!selected ? (
              <div className="panel py-14 text-center">
                <div
                  className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border-2 border-ink-200 shadow-raise mb-3"
                >
                  <BookUser className="h-6 w-6 text-ink-400" />
                </div>
                <div className="font-display text-lg text-ink-900">Sélectionnez un contact</div>
                <p className="mt-1 text-xs text-ink-500 px-4">
                  Cliquez sur un employé dans la liste pour voir ses coordonnées.
                </p>
              </div>
            ) : (
              <div
                className="relative panel overflow-hidden animate-slide-up"
                style={{ background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 80%)' }}
              >
                {/* halo */}
                <div
                  className="absolute -top-16 -right-16 h-40 w-40 rounded-full pointer-events-none"
                  style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
                />
                <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

                {/* Bouton fermer */}
                <button
                  onClick={() => setSelected(null)}
                  className="absolute top-3 right-3 h-7 w-7 flex items-center justify-center text-ink-500
                             hover:text-ink-900 hover:bg-white rounded-md border border-ink-200 shadow-flat
                             transition-colors z-10"
                  aria-label="Fermer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                <div className="relative p-5">
                  {/* Avatar + nom */}
                  <div className="flex items-center gap-4 mb-5">
                    <BigAvatar emp={selected} />
                    <div className="min-w-0">
                      <div className="font-display text-2xl text-ink-900 leading-tight">
                        {selected.prenom}{' '}
                        <em className="not-italic text-gradient-y">{selected.nom}</em>
                      </div>
                      {selected.poste && (
                        <div className="mt-1.5 text-sm font-semibold text-ink-700">{selected.poste}</div>
                      )}
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                        {selected.departement && (
                          <span className="tag-accent">{selected.departement}</span>
                        )}
                        {selected.actif ? (
                          <span className="tag-success">
                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                            Actif
                          </span>
                        ) : (
                          <span className="tag" style={{ background: '#F4F2E6', color: '#6A6657' }}>
                            Inactif
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Coordonnées */}
                  <div className="space-y-2 mb-5">
                    <ContactRow
                      icon={Mail}
                      label="Email"
                      value={selected.email}
                      href={selected.email ? `mailto:${selected.email}` : undefined}
                      tone="blue"
                    />
                    <ContactRow
                      icon={Phone}
                      label="Téléphone"
                      value={selected.telephone}
                      href={selected.telephone ? `tel:${selected.telephone}` : undefined}
                      tone="emerald"
                    />
                    <ContactRow
                      icon={MapPin}
                      label="Adresse"
                      value={selected.adresse}
                      tone="amber"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to={`/app/employes/${selected.id}`}>
                        <ExternalLink className="h-3.5 w-3.5" />
                        Fiche complète
                      </Link>
                    </Button>
                    <Button asChild variant="accent" size="sm" className="flex-1">
                      <Link to={`/app/badge?emp=${selected.id}`}>
                        <IdCard className="h-3.5 w-3.5" />
                        Badge
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ════════ SUB-COMPONENTS ════════ */

function ContactRow({
  icon: Icon, label, value, href, tone,
}: {
  icon: any;
  label: string;
  value?: string;
  href?: string;
  tone: 'blue' | 'emerald' | 'amber';
}) {
  const tones = {
    blue:    { bg: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)', glow: 'rgba(59, 130, 246, 0.3)', hover: 'hover:border-blue-300' },
    emerald: { bg: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.3)', hover: 'hover:border-emerald-300' },
    amber:   { bg: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', glow: 'rgba(245, 158, 11, 0.3)', hover: 'hover:border-amber-300' },
  }[tone];

  const inner = (
    <>
      <div
        className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center shadow-flat"
        style={{ background: tones.bg, boxShadow: `0 2px 6px -1px ${tones.glow}` }}
      >
        <Icon className="h-4 w-4 text-white" strokeWidth={2.5} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="label-micro mb-0.5">{label}</div>
        <div className="text-sm font-semibold text-ink-900 break-all leading-snug">
          {value || <span className="text-ink-400 font-normal">—</span>}
        </div>
      </div>
      {href && value && (
        <ExternalLink className="h-3.5 w-3.5 text-ink-400 shrink-0" />
      )}
    </>
  );

  const baseCls = `flex items-center gap-3 p-3 rounded-md bg-white border border-ink-200 shadow-flat transition-all`;

  if (href && value) {
    return (
      <a href={href} className={`${baseCls} ${tones.hover} hover:-translate-y-0.5 hover:shadow-raise group`}>
        {inner}
      </a>
    );
  }
  return <div className={baseCls}>{inner}</div>;
}

function Avatar({ emp }: { emp: Emp }) {
  if (emp.photo_b64) {
    return (
      <img
        src={`data:image/png;base64,${emp.photo_b64}`}
        className="h-10 w-10 object-cover rounded-md shrink-0 shadow-flat"
        style={{ border: '2px solid #F5C518' }}
        alt=""
      />
    );
  }
  const init = `${(emp.prenom || ' ')[0]}${(emp.nom || ' ')[0]}`.toUpperCase();
  return (
    <div
      className="h-10 w-10 shrink-0 bg-white rounded-md flex items-center justify-center
                 font-mono text-xs font-bold text-ink-900 shadow-flat"
      style={{ border: '2px solid #F5C518' }}
    >
      {init || '?'}
    </div>
  );
}

function BigAvatar({ emp }: { emp: Emp }) {
  if (emp.photo_b64) {
    return (
      <img
        src={`data:image/png;base64,${emp.photo_b64}`}
        className="h-20 w-20 object-cover rounded-lg shadow-raise shrink-0"
        style={{ border: '3px solid #F5C518' }}
        alt=""
      />
    );
  }
  const init = `${(emp.prenom || ' ')[0]}${(emp.nom || ' ')[0]}`.toUpperCase();
  return (
    <div
      className="h-20 w-20 shrink-0 bg-white rounded-lg flex items-center justify-center
                 font-display text-2xl font-bold text-ink-900 shadow-raise"
      style={{ border: '3px solid #F5C518' }}
    >
      {init || '?'}
    </div>
  );
}