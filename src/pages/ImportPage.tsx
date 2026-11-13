import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload, CheckCircle2, XCircle, ArrowRight, Eye, Plug, X, KeyRound, Server,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  dbTypes, dbTestConnection, dbTestQuery, dbTestMongo, dbTestSsh,
  dbImportFile, dbImportFromDb, dbImportFromSsh,
} from '@/lib/api_routes/imp_migr_api';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════════════
   LOGOS — Simple Icons via jsDelivr (SVG monochrome).
   ════════════════════════════════════════════════════════════════════════ */
const ICONS = {
  mysql:       { slug: 'mysql',              color: '#4479A1' },
  postgresql:  { slug: 'postgresql',         color: '#4169E1' },
  mariadb:     { slug: 'mariadb',            color: '#003545' },
  sqlserver:   { slug: 'microsoftsqlserver', color: '#CC2927' },
  oracle:      { slug: 'oracle',             color: '#F80000' },
  mongodb:     { slug: 'mongodb',            color: '#47A248' },
  excel:       { slug: 'microsoftexcel',     color: '#217346' },
  csv:         { slug: 'files',              color: '#7A7A70' },
  json:        { slug: 'json',               color: '#7A7A70' },
  ssh:         { slug: 'openssh',            color: '#231F20' },
} as const;

type IconKey = keyof typeof ICONS;
const FALLBACK_COLOR = '#A8A89E';

function getIconEntry(k: IconKey | string): { slug: string; color: string } | null {
  return (ICONS as Record<string, { slug: string; color: string }>)[k as string] || null;
}

/** Composant logo défensif — ne crashe jamais si la clé est inconnue. */
function BrandIcon({
  k, color, size = 22, className = '',
}: { k: IconKey | string; color?: string; size?: number; className?: string }) {
  const entry = getIconEntry(k);
  if (!entry) {
    return (
      <span
        aria-hidden
        className={className}
        style={{
          display: 'inline-block',
          width: size,
          height: size,
          backgroundColor: color || FALLBACK_COLOR,
          borderRadius: 4,
          opacity: 0.4,
        }}
      />
    );
  }
  const url = `https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/${entry.slug}.svg`;
  const c = color || entry.color;
  return (
    <span
      aria-hidden
      className={className}
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        backgroundColor: c,
        WebkitMask: `url(${url}) no-repeat center / contain`,
                mask: `url(${url}) no-repeat center / contain`,
      }}
    />
  );
}

/* ════════════════════════════════════════════════════════════════════════ */

type SqlKind = 'mysql' | 'postgresql' | 'mariadb' | 'sqlserver' | 'oracle';
type Source = SqlKind | 'mongodb' | 'file' | 'ssh';

const SQL_DEFAULTS: Record<string, number> = {
  mysql: 3306, postgresql: 5432, postgres: 5432, mariadb: 3306,
  sqlserver: 1433, mssql: 1433, oracle: 1521,
};

function rowsCount(r: any): number | null {
  if (!r) return null;
  if (typeof r.imported === 'number') return r.imported;
  if (typeof r.inserted === 'number') return r.inserted;
  if (typeof r.count === 'number') return r.count;
  if (Array.isArray(r.rows)) return r.rows.length;
  if (Array.isArray(r.data)) return r.data.length;
  return null;
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */
export default function ImportPage() {
  const [source, setSource] = useState<Source>('file');
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);
  useEffect(() => {
    dbTypes()
      .then((r: any) => {
        // r est directement le tableau DATABASE
        if (Array.isArray(r)) {
          setAvailableTypes(r.map((item: any) => item.name || item.driver)); // ou item.driver
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 animate-fade-in">
      <header className="mb-10">
        <div className="label-micro mb-3">{tt("Données · Import")}</div>
        <h1 className="font-display text-5xl leading-[1.05] text-ink-950 tracking-tight">{tt("Importer vos")}{" "}<em className="not-italic text-accent-600">{tt("employés")}</em>
        </h1>
        <p className="mt-3 text-sm text-ink-600 max-w-2xl">{tt("Connectez-vous directement à votre base existante, ou téléversez un fichier Excel/CSV. La source est détectée et préservée pendant tout le processus.")}</p>
      </header>

      <section className="mb-10">
        <div className="section-rule mb-5">
          <div className="label-micro mb-2">{tt("Étape 1")}</div>
          <h2 className="section-title">{tt("Choisir la source")}</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-px bg-ink-200 border border-ink-200 rounded-lg overflow-hidden">
          <SourceTile k="file"       label={tt("Fichier")}      sublabel={tt("Excel / CSV")}  active={source === 'file'}       onClick={() => setSource('file')} />
          <SourceTile k="mysql"      label={tt("MySQL")}        sublabel={tt("Relationnel")} active={source === 'mysql'}      onClick={() => setSource('mysql')} />
          <SourceTile k="postgresql" label={tt("PostgreSQL")}   sublabel={tt("Relationnel")} active={source === 'postgresql'} onClick={() => setSource('postgresql')} />
          <SourceTile k="mariadb"    label={tt("MariaDB")}      sublabel={tt("Relationnel")} active={source === 'mariadb'}    onClick={() => setSource('mariadb')} />
          <SourceTile k="sqlserver"  label={tt("SQL Server")}   sublabel={tt("Relationnel")} active={source === 'sqlserver'}  onClick={() => setSource('sqlserver')} />
          <SourceTile k="oracle"     label={tt("Oracle")}       sublabel={tt("Relationnel")} active={source === 'oracle'}     onClick={() => setSource('oracle')} />
          <SourceTile k="mongodb"    label={tt("MongoDB")}      sublabel={tt("NoSQL")}       active={source === 'mongodb'}    onClick={() => setSource('mongodb')} />
          <SourceTile k="ssh"        label={tt("SSH Tunnel")}   sublabel={tt("Avancé")}      active={source === 'ssh'}        onClick={() => setSource('ssh')} />
        </div>
      </section>

      <section>
        <div className="section-rule mb-5">
          <div className="label-micro mb-2">{tt("Étape 2")}</div>
          <h2 className="section-title">{titleForSource(source)}</h2>
        </div>

        {source === 'file' && <FileMode />}
        {(['mysql','postgresql','mariadb','sqlserver','oracle'] as SqlKind[]).includes(source as SqlKind) && (
          <SqlMode kind={source as SqlKind} availableTypes={availableTypes} />
        )}
        {source === 'mongodb' && <MongoMode />}
        {source === 'ssh' && <SshMode />}
      </section>
    </div>
  );
}

function titleForSource(s: Source): string {
  if (s === 'file') return 'Téléverser un fichier';
  if (s === 'mongodb') return 'Connexion MongoDB';
  if (s === 'ssh') return 'Connexion via tunnel SSH';
  return `Connexion ${s.toUpperCase()}`;
}

/* ════════════════════════════════════════════════════════════════════════
   TUILE DE SOURCE
   ════════════════════════════════════════════════════════════════════════ */
function SourceTile({
  k, label, sublabel, active, onClick,
}: {
  k: IconKey; label: string; sublabel: string; active: boolean; onClick: () => void;
}) {
  const entry = getIconEntry(k);
  const activeColor = entry?.color ?? FALLBACK_COLOR;
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'group relative bg-white p-4 flex flex-col items-center text-center gap-2',
        'transition-all duration-150',
        active ? 'bg-accent-50' : 'hover:bg-ink-50',
      ].join(' ')}
    >
      <BrandIcon
        k={k}
        size={28}
        color={active ? activeColor : FALLBACK_COLOR}
        className={[
          'transition-colors duration-150',
          !active && 'group-hover:!bg-ink-700',
        ].filter(Boolean).join(' ')}
      />
      <div>
        <div className={[
          'text-[12px] font-medium leading-tight',
          active ? 'text-ink-950' : 'text-ink-800',
        ].join(' ')}>
          {label}
        </div>
        <div className="text-[10px] uppercase tracking-[0.12em] text-ink-500 mt-1">
          {sublabel}
        </div>
      </div>
      {active && (
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-8 bg-accent-400" />
      )}
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   FILE MODE
   ════════════════════════════════════════════════════════════════════════ */
function FileMode() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const ext = useMemo(() => (file?.name.split('.').pop() || '').toLowerCase(), [file]);

  async function submit() {
    if (!file) { toast.error(tt("Sélectionnez un fichier")); return; }
    setLoading(true); setResult(null);
    try {
      const r = await dbImportFile(file);
      setResult(r);
      const n = rowsCount(r);
      toast.success(n !== null ? tt("{{n}} ligne(s) importée(s)", { n }) : tt("Import terminé"));
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de l'import"));
    } finally { setLoading(false); }
  }

  // Choix défensif de l'icône selon l'extension
  const fileIconKey: IconKey =
    ext === 'csv'  ? 'csv'
  : ext === 'json' ? 'json'
  : 'excel';
  const fileIconColor =
    ext === 'csv'  ? '#7A7A70'
  : ext === 'json' ? '#7A7A70'
  : (getIconEntry('excel')?.color ?? '#217346');

  return (
    <div className="panel p-6 space-y-5">
      <div className="flex items-center gap-6 pb-5 border-b border-ink-200">
        <FormatChip k="excel" label={tt("Excel")} exts=".xlsx, .xls" />
        <FormatChip k="csv"   label={tt("CSV")}   exts=".csv" />
        <FormatChip k="json"  label={tt("JSON")}  exts=".json" />
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault(); setDragOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) setFile(f);
        }}
        className={[
          'relative cursor-pointer rounded-md border-2 border-dashed transition-colors',
          'flex flex-col items-center justify-center text-center px-6 py-12',
          dragOver
            ? 'border-accent-500 bg-accent-50'
            : file
              ? 'border-ink-300 bg-ink-50'
              : 'border-ink-300 bg-white hover:bg-ink-50 hover:border-ink-400',
        ].join(' ')}
      >
        {file ? (
          <>
            <div className="flex items-center gap-3 mb-3">
              <BrandIcon k={fileIconKey} size={32} color={fileIconColor} />
              <div className="text-start">
                <div className="text-sm font-medium text-ink-900">{file.name}</div>
                <div className="text-[11px] text-ink-500 font-mono tabular-nums">{tt("{{toFixed}} Ko · {{toUpperCase}}", { toFixed: (file.size / 1024).toFixed(1), toUpperCase: ext.toUpperCase() })}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
              className="text-[11px] text-ink-500 hover:text-ink-950 inline-flex items-center gap-1"
            >
              <X className="h-3 w-3" />{" "}{tt("Retirer le fichier")}</button>
          </>
        ) : (
          <>
            <Upload className="h-6 w-6 text-ink-400 mb-3" />
            <div className="text-sm font-medium text-ink-800">{tt("Glissez votre fichier ici, ou")}{" "}<span className="underline decoration-accent-500 decoration-2 underline-offset-4">
                parcourez
              </span>
            </div>
            <div className="label-micro mt-2">{tt("Excel · CSV · JSON")}</div>
          </>
        )}
        <input
          ref={inputRef} type="file" accept=".xlsx,.xls,.csv,.json"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={!file || loading} onClick={() => { setFile(null); setResult(null); }}>{tt("Réinitialiser")}</Button>
        <Button variant="accent" disabled={!file || loading} onClick={submit} loading={loading}>
          <Upload className="h-3.5 w-3.5" />{" "}{tt("Importer le fichier")}</Button>
      </div>

      {result && <ResultPanel data={result} />}
    </div>
  );
}

function FormatChip({ k, label, exts }: { k: IconKey; label: string; exts: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandIcon k={k} size={20} />
      <div>
        <div className="text-[12px] font-medium text-ink-900 leading-none">{label}</div>
        <div className="text-[10px] font-mono text-ink-500 mt-1">{exts}</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   SQL MODE
   ════════════════════════════════════════════════════════════════════════ */
function SqlMode({ kind, availableTypes }: { kind: SqlKind; availableTypes: string[] }) {
  const [form, setForm] = useState({
    host: '', port: String(SQL_DEFAULTS[kind] || ''),
    user: '', password: '', database: '', table: '', query: '',
  });
  const [testing, setTesting] = useState(false);
  const [testOk, setTestOk] = useState<boolean | null>(null);
  const [importing, setImporting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    setForm((f) => ({ ...f, port: String(SQL_DEFAULTS[kind] || '') }));
    setTestOk(null); setResult(null); setPreview(null);
  }, [kind]);

  const update = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setTestOk(null);
  };

  const payload = () => ({
    driver: kind,                // ✅
    host: form.host,
    port: Number(form.port),
    user: form.user,
    password: form.password,
    db_name: form.database,      // ✅
    query: form.query || undefined,
    limit: 1000,                  // valeur par défaut
  });

  const canTest = !!form.host && !!form.database;

  async function test() {
    setTesting(true); setTestOk(null);
    try { await dbTestConnection(payload()); setTestOk(true); toast.success(tt("Connexion réussie")); }
    catch (e: any) { setTestOk(false); toast.error(e?.message || tt("Échec")); }
    finally { setTesting(false); }
  }
  async function runPreview() {
    if (!form.query && !form.table) { toast.error(tt("Indiquez une table ou une requête")); return; }
    setPreviewing(true); setPreview(null);
    try { setPreview(await dbTestQuery(payload())); }
    catch (e: any) { toast.error(e?.message || tt("Échec de l'aperçu")); }
    finally { setPreviewing(false); }
  }
  async function doImport() {
    setImporting(true); setResult(null);
    try {
      const r = await dbImportFromDb(payload());
      setResult(r);
      const n = rowsCount(r);
      toast.success(n !== null ? tt("{{n}} ligne(s) importée(s)", { n }) : tt("Import terminé"));
    } catch (e: any) { toast.error(e?.message || tt("Échec de l'import")); }
    finally { setImporting(false); }
  }

  const defaultPort = SQL_DEFAULTS[kind] ?? '—';

  return (
    <div className="panel">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ink-200">
        <div className="flex items-center gap-3">
          <BrandIcon k={kind} size={28} />
          <div>
            <div className="font-display text-lg text-ink-950 leading-none">
              {kind.toUpperCase()}
            </div>
            <div className="text-[11px] text-ink-500 mt-1">{tt("Port par défaut ·")}{" "}<span className="font-mono">{defaultPort}</span>
            </div>
          </div>
        </div>
        <ConnectionState ok={testOk} />
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-x-5 gap-y-5">
          <Field label={tt("Hôte")} required className="md:col-span-4">
            <Input value={form.host} onChange={(e) => update('host', e.target.value)} placeholder="db.exemple.com" />
          </Field>
          <Field label={tt("Port")} required className="md:col-span-2">
            <Input value={form.port} onChange={(e) => update('port', e.target.value)} className="font-mono" />
          </Field>

          <Field label={tt("Utilisateur")} required className="md:col-span-3">
            <Input value={form.user} onChange={(e) => update('user', e.target.value)} autoComplete="off" />
          </Field>
          <Field label={tt("Mot de passe")} required className="md:col-span-3">
            <Input value={form.password} onChange={(e) => update('password', e.target.value)}
                   type="password" autoComplete="new-password" />
          </Field>

          <Field label={tt("Base de données")} required className="md:col-span-3">
            <Input value={form.database} onChange={(e) => update('database', e.target.value)} placeholder="rh_db" />
          </Field>
          <Field label={tt("Table")} hint={tt("Optionnel")} className="md:col-span-3">
            <Input value={form.table} onChange={(e) => update('table', e.target.value)} placeholder="employes" />
          </Field>

          <Field label={tt("Requête SQL")} hint={tt("Prend le pas sur la table si renseigné")} className="md:col-span-6">
            <Textarea
              value={form.query}
              onChange={(e) => update('query', e.target.value)}
              rows={3}
              className="font-mono text-[12px]"
              placeholder={tt("SELECT id, nom, prenom FROM employes WHERE actif = 1")}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-ink-100">
          <Button variant="ghost" onClick={test} disabled={!canTest} loading={testing}>
            <Plug className="h-3.5 w-3.5" />{" "}{tt("Tester")}</Button>
          <Button variant="outline" onClick={runPreview} disabled={!canTest} loading={previewing}>
            <Eye className="h-3.5 w-3.5" />{" "}{tt("Aperçu")}</Button>
          <Button variant="accent" onClick={doImport} disabled={!canTest} loading={importing}>
            <ArrowRight className="h-3.5 w-3.5" />{" "}{tt("Importer")}</Button>
        </div>

        {preview && <ResultPanel data={preview} title={tt("Aperçu")} />}
        {result && <ResultPanel data={result} title={tt("Résultat de l'import")} success />}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MONGODB MODE
   ════════════════════════════════════════════════════════════════════════ */
function MongoMode() {
  const [uri, setUri] = useState('');
  const [database, setDatabase] = useState('');
  const [collection, setCollection] = useState('');
  const [testing, setTesting] = useState(false);
  const [testOk, setTestOk] = useState<boolean | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function test() {
    setTesting(true); setTestOk(null);
    try { await dbTestMongo(uri); setTestOk(true); toast.success(tt("Connexion MongoDB réussie")); }
    catch (e: any) { setTestOk(false); toast.error(e?.message || tt("Échec")); }
    finally { setTesting(false); }
  }
  async function doImport() {
    setImporting(true); setResult(null);
    try {
      const r = await dbImportFromDb({ db_type: 'mongodb', uri, database, collection, table: collection });
      setResult(r);
      const n = rowsCount(r);
      toast.success(n !== null ? tt("{{n}} document(s) importé(s)", { n }) : tt("Import terminé"));
    } catch (e: any) { toast.error(e?.message || tt("Échec de l'import")); }
    finally { setImporting(false); }
  }

  return (
    <div className="panel">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ink-200">
        <div className="flex items-center gap-3">
          <BrandIcon k="mongodb" size={28} />
          <div>
            <div className="font-display text-lg text-ink-950 leading-none">{tt("MongoDB")}</div>
            <div className="text-[11px] text-ink-500 mt-1">{tt("Base NoSQL · URI standard")}</div>
          </div>
        </div>
        <ConnectionState ok={testOk} />
      </div>

      <div className="p-6 space-y-5">
        <Field label={tt("URI de connexion")} required hint={tt("mongodb:// ou mongodb+srv://")}>
          <Input
            value={uri}
            onChange={(e) => { setUri(e.target.value); setTestOk(null); }}
            placeholder={tt("mongodb+srv://user:pass@cluster.exemple.com/admin")}
            type="password"
            autoComplete="off"
            className="font-mono text-[12px]"
          />
        </Field>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
          <Field label={tt("Base")}>
            <Input value={database} onChange={(e) => setDatabase(e.target.value)} placeholder="rh" />
          </Field>
          <Field label={tt("Collection")} required>
            <Input value={collection} onChange={(e) => setCollection(e.target.value)} placeholder="employes" />
          </Field>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-ink-100">
          <Button variant="ghost" onClick={test} disabled={!uri} loading={testing}>
            <Plug className="h-3.5 w-3.5" />{" "}{tt("Tester")}</Button>
          <Button variant="accent" onClick={doImport} disabled={!uri || !collection} loading={importing}>
            <ArrowRight className="h-3.5 w-3.5" />{" "}{tt("Importer")}</Button>
        </div>

        {result && <ResultPanel data={result} title={tt("Résultat")} success />}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   SSH MODE
   ════════════════════════════════════════════════════════════════════════ */
function SshMode() {
  const [form, setForm] = useState({
    ssh_host: '', ssh_port: '22', ssh_user: '', ssh_password: '', ssh_key: '',
    db_type: 'mysql' as SqlKind, db_host: '127.0.0.1', db_port: '3306',
    db_user: '', db_password: '', database: '', table: '', query: '',
  });
  const [testing, setTesting] = useState(false);
  const [testOk, setTestOk] = useState<boolean | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);

  function up<K extends keyof typeof form>(k: K, v: any) {
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === 'db_type') {
        const def = SQL_DEFAULTS[String(v).toLowerCase()];
        if (def) next.db_port = String(def);
      }
      return next;
    });
    setTestOk(null);
  }

  const payload = () => ({
    ssh_host: form.ssh_host,
    ssh_port: Number(form.ssh_port) || 22,
    ssh_user: form.ssh_user,
    ssh_password: form.ssh_password || undefined,
    ssh_key: form.ssh_key || undefined,
    driver: form.db_type,   // ← corrigé
    db_host: form.db_host,
    db_port: Number(form.db_port) || undefined,
    db_user: form.db_user,
    db_password: form.db_password,
    database: form.database,
    table: form.table || undefined,
    query: form.query || undefined,
  });


  async function test() {
    setTesting(true); setTestOk(null);
    try { await dbTestSsh(payload()); setTestOk(true); toast.success(tt("Tunnel SSH actif")); }
    catch (e: any) { setTestOk(false); toast.error(e?.message || tt("Échec")); }
    finally { setTesting(false); }
  }
  async function doImport() {
    setImporting(true); setResult(null);
    try {
      const r = await dbImportFromSsh(payload());
      setResult(r);
      const n = rowsCount(r);
      toast.success(n !== null ? tt("{{n}} ligne(s) importée(s)", { n }) : tt("Import terminé"));
    } catch (e: any) { toast.error(e?.message || tt("Échec")); }
    finally { setImporting(false); }
  }

  // Icône défensive pour le bloc "Base derrière le tunnel"
  const dbIconKey: IconKey =
    (['mysql','postgresql','mariadb','sqlserver','oracle'] as IconKey[]).includes(form.db_type as IconKey)
      ? (form.db_type as IconKey)
      : 'mysql';

  return (
    <div className="space-y-5">
      {/* Bloc SSH */}
      <div className="panel">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ink-200">
          <div className="flex items-center gap-3">
            <Server className="h-6 w-6 text-ink-700" />
            <div>
              <div className="font-display text-lg text-ink-950 leading-none">{tt("Serveur SSH")}</div>
              <div className="text-[11px] text-ink-500 mt-1">{tt("Point d'entrée du tunnel")}</div>
            </div>
          </div>
          <ConnectionState ok={testOk} />
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-6 gap-x-5 gap-y-5">
          <Field label={tt("Hôte")} required className="md:col-span-3">
            <Input value={form.ssh_host} onChange={(e) => up('ssh_host', e.target.value)} placeholder="ssh.exemple.com" />
          </Field>
          <Field label={tt("Port")} className="md:col-span-1">
            <Input value={form.ssh_port} onChange={(e) => up('ssh_port', e.target.value)} className="font-mono" />
          </Field>
          <Field label={tt("Utilisateur")} required className="md:col-span-2">
            <Input value={form.ssh_user} onChange={(e) => up('ssh_user', e.target.value)} />
          </Field>

          <Field label={tt("Mot de passe SSH")} hint={tt("Ou utilisez une clé privée")} className="md:col-span-2">
            <Input value={form.ssh_password} onChange={(e) => up('ssh_password', e.target.value)}
                   type="password" autoComplete="new-password" />
          </Field>
          <Field label={tt("Clé privée (PEM)")} className="md:col-span-4">
            <div className="relative">
              <KeyRound className="h-3.5 w-3.5 absolute start-3 top-3 text-ink-400 z-10" />
              <Textarea
                value={form.ssh_key} onChange={(e) => up('ssh_key', e.target.value)}
                rows={3}
                className="font-mono text-[11px] ps-9"
                placeholder={tt("-----BEGIN OPENSSH PRIVATE KEY-----")}
              />
            </div>
          </Field>
        </div>
      </div>

      {/* Bloc DB derrière le tunnel */}
      <div className="panel">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ink-200">
          <div className="flex items-center gap-3">
            <BrandIcon k={dbIconKey} size={28} />
            <div>
              <div className="font-display text-lg text-ink-950 leading-none">{tt("Base derrière le tunnel")}</div>
              <div className="text-[11px] text-ink-500 mt-1">{tt("Accessible depuis le serveur SSH")}</div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-x-5 gap-y-5">
            <Field label={tt("Type")} required className="md:col-span-2">
              <Select value={form.db_type} onChange={(e) => up('db_type', e.target.value as SqlKind)}>
                {(['mysql','postgresql','mariadb','sqlserver','oracle'] as SqlKind[]).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label={tt("Hôte (depuis SSH)")} required className="md:col-span-3">
              <Input value={form.db_host} onChange={(e) => up('db_host', e.target.value)} placeholder="127.0.0.1" />
            </Field>
            <Field label={tt("Port")} className="md:col-span-1">
              <Input value={form.db_port} onChange={(e) => up('db_port', e.target.value)} className="font-mono" />
            </Field>

            <Field label={tt("Utilisateur")} required className="md:col-span-3">
              <Input value={form.db_user} onChange={(e) => up('db_user', e.target.value)} autoComplete="off" />
            </Field>
            <Field label={tt("Mot de passe")} required className="md:col-span-3">
              <Input value={form.db_password} onChange={(e) => up('db_password', e.target.value)}
                     type="password" autoComplete="new-password" />
            </Field>

            <Field label={tt("Base")} required className="md:col-span-3">
              <Input value={form.database} onChange={(e) => up('database', e.target.value)} />
            </Field>
            <Field label={tt("Table")} hint={tt("Optionnel")} className="md:col-span-3">
              <Input value={form.table} onChange={(e) => up('table', e.target.value)} placeholder="employes" />
            </Field>

            <Field label={tt("Requête SQL")} className="md:col-span-6">
              <Textarea
                value={form.query} onChange={(e) => up('query', e.target.value)} rows={3}
                className="font-mono text-[12px]"
                placeholder={tt("SELECT * FROM employes")}
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-ink-100">
            <Button variant="ghost" onClick={test} disabled={!form.ssh_host || !form.database} loading={testing}>
              <Plug className="h-3.5 w-3.5" />{" "}{tt("Tester le tunnel")}</Button>
            <Button variant="accent" onClick={doImport} disabled={!form.ssh_host || !form.database} loading={importing}>
              <ArrowRight className="h-3.5 w-3.5" />{" "}{tt("Importer")}</Button>
          </div>

          {result && <ResultPanel data={result} title={tt("Résultat")} success />}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   STATUS + RESULT
   ════════════════════════════════════════════════════════════════════════ */
function ConnectionState({ ok }: { ok: boolean | null }) {
  if (ok === null) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-500">
        <span className="h-1.5 w-1.5 rounded-full bg-ink-300" />{tt("Non testé")}</span>
    );
  }
  if (ok) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-success">
        <CheckCircle2 className="h-3.5 w-3.5" />{" "}{tt("Connecté")}</span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-danger">
      <XCircle className="h-3.5 w-3.5" />{" "}{tt("Échec")}</span>
  );
}

function ResultPanel({
  data, title = 'Résultat', success = false,
}: { data: any; title?: string; success?: boolean }) {
  const n = rowsCount(data);
  const rows: any[] =
    Array.isArray(data?.rows) ? data.rows :
    Array.isArray(data?.data) ? data.data :
    Array.isArray(data?.preview) ? data.preview : [];
  const columns: string[] =
    data?.columns || data?.fields ||
    (rows[0] ? Object.keys(rows[0]).slice(0, 8) : []);

  return (
    <div className="border border-ink-200 rounded-md overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-ink-50 border-b border-ink-200">
        <div className="flex items-center gap-2">
          {success && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
          <span className="label-micro normal-case tracking-normal text-ink-700 font-medium text-[12px]">
            {title}
          </span>
        </div>
        {n !== null && (
          <span className="text-[11px] font-mono text-ink-600 tabular-nums">{tt("{{count}} ligne(s)", { count: n })}</span>
        )}
      </div>

      {rows.length > 0 && columns.length > 0 ? (
        <div className="overflow-auto max-h-72">
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-white">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="label-micro text-start px-3 py-2 border-b border-ink-200 bg-ink-50">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 50).map((row, idx) => (
                <tr key={idx} className="border-b border-ink-100 hover:bg-ink-50">
                  {columns.map((c) => (
                    <td key={c} className="px-3 py-1.5 font-mono text-[11px] text-ink-800 tabular-nums whitespace-nowrap">
                      {formatCell(row?.[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre className="text-[11px] font-mono text-ink-700 p-3 overflow-auto max-h-64 whitespace-pre-wrap break-all bg-white">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}

function formatCell(v: any): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  const s = String(v);
  return s.length > 80 ? s.slice(0, 80) + '…' : s;
}