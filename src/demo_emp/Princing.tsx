const PRIX_PAR_EMPLOYE = 2000; // FCFA / employé / mois
const PRIX_FORFAIT = 25000; // FCFA / mois (illimité)
const PALIERS = [1, 3, 6, 12];
const DUREES = [1, 3, 6, 12];

function formatFCFA(n: number) {
    return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

// Mois offerts sur les longs engagements
function moisOfferts(mois: number) {
    if (mois === 12) return 2;
    if (mois === 6) return 1;
    return 0;
}

type Formule = "par_employe" | "forfait" | "sur_mesure";
type Method = "virement" | "paypal";

function PricingSection() {
    const [formule, setFormule] = useState<Formule>("forfait");
    const [palier, setPalier] = useState<number>(3);
    const [mois, setMois] = useState<number>(3);
    const [method, setMethod] = useState<Method>("paypal");

    const sim = useMemo(() => {
        if (formule === "sur_mesure") {
            return { total: 0, mensuel: 0, offerts: 0, surDevis: true };
        }
        const base =
            formule === "forfait" ? PRIX_FORFAIT : PRIX_PAR_EMPLOYE * palier;
        const offerts = moisOfferts(mois);
        const moisFactures = Math.max(mois - offerts, 1);
        const total = base * moisFactures;
        const mensuel = Math.round(total / mois);
        return { total, mensuel, offerts, surDevis: false };
    }, [formule, palier, mois]);

    return (
        <section id="pricing" className="py-24">
            <div className="max-w-7xl mx-auto px-6">
                <SectionHeader
                    eyebrow="Tarification Simple"
                    title="Des formules adaptées à votre taille"
                    description="Forfait illimité, facturation par employé, ou déploiement sur votre propre infrastructure. Simulez votre tarif en FCFA en quelques clics."
                    align="center"
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* ===== Colonne configuration ===== */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Type de formule */}
                        <div className="panel p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Layers className="h-4 w-4 text-accent-600" />
                                <span className="label-micro !mb-0">
                                    Type de formule
                                </span>
                            </div>
                            <div className="grid sm:grid-cols-3 gap-3">
                                <FormuleCard
                                    active={formule === "forfait"}
                                    onClick={() => setFormule("forfait")}
                                    Icon={Sparkles}
                                    title="Forfait illimité"
                                    subtitle="Employés illimités"
                                    hint={`${formatFCFA(PRIX_FORFAIT)} / mois`}
                                />
                                <FormuleCard
                                    active={formule === "par_employe"}
                                    onClick={() => setFormule("par_employe")}
                                    Icon={Users}
                                    title="Par employé"
                                    subtitle="Évolutif par paliers"
                                    hint={`${formatFCFA(PRIX_PAR_EMPLOYE)} / employé`}
                                />
                                <FormuleCard
                                    active={formule === "sur_mesure"}
                                    onClick={() => setFormule("sur_mesure")}
                                    Icon={Server}
                                    title="Sur mesure"
                                    subtitle="Local / On-premise"
                                    hint="Sur devis"
                                />
                            </div>
                        </div>

                        {/* Paliers — uniquement par_employe */}
                        {formule === "par_employe" && (
                            <div className="panel p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Users className="h-4 w-4 text-accent-600" />
                                    <span className="label-micro !mb-0">
                                        Nombre d'employés
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {PALIERS.map((p) => (
                                        <SelectTile
                                            key={p}
                                            active={palier === p}
                                            onClick={() => setPalier(p)}
                                        >
                                            <span className="font-display text-2xl text-ink-900 leading-none">
                                                {p}
                                            </span>
                                            <span className="text-[11px] uppercase tracking-wider font-bold text-ink-500 mt-1">
                                                {p > 1 ? "employés" : "employé"}
                                            </span>
                                        </SelectTile>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Durée — sauf sur_mesure */}
                        {formule !== "sur_mesure" && (
                            <div className="panel p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Clock className="h-4 w-4 text-accent-600" />
                                    <span className="label-micro !mb-0">
                                        Durée d'engagement
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {DUREES.map((m) => {
                                        const off = moisOfferts(m);
                                        return (
                                            <SelectTile
                                                key={m}
                                                active={mois === m}
                                                onClick={() => setMois(m)}
                                            >
                                                <span className="font-display text-2xl text-ink-900 leading-none">
                                                    {m}
                                                </span>
                                                <span className="text-[11px] uppercase tracking-wider font-bold text-ink-500 mt-1">
                                                    {m > 1 ? "mois" : "mois"}
                                                </span>
                                                {off > 0 && (
                                                    <span className="tag-success mt-2 inline-flex items-center gap-1">
                                                        <TrendingDown className="h-3 w-3" />
                                                        +{off} offert
                                                        {off > 1 ? "s" : ""}
                                                    </span>
                                                )}
                                            </SelectTile>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Méthode de paiement — sauf sur_mesure */}
                        {formule !== "sur_mesure" && (
                            <div className="panel p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <CreditCard className="h-4 w-4 text-accent-600" />
                                    <span className="label-micro !mb-0">
                                        Mode de paiement
                                    </span>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <MethodTile
                                        active={method === "paypal"}
                                        onClick={() => setMethod("paypal")}
                                        Icon={CreditCard}
                                        title="Carte bancaire"
                                        subtitle="PayPal · Visa, Mastercard"
                                    />
                                    <MethodTile
                                        active={method === "virement"}
                                        onClick={() => setMethod("virement")}
                                        Icon={Wallet}
                                        title="Virement bancaire"
                                        subtitle="Local · Devise FCFA"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Bandeau Cloud → On-premise (mise en évidence) */}
                        <div className="panel-accent p-6">
                            <div className="flex items-start gap-4">
                                <div className="h-11 w-11 rounded-lg bg-white border border-ink-200 flex items-center justify-center shadow-flat shrink-0">
                                    <Server className="h-5 w-5 text-accent-600" />
                                </div>
                                <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                        <h3 className="font-display text-xl text-ink-900">
                                            Cloud aujourd'hui, autonomie totale
                                            demain
                                        </h3>
                                        <span className="tag-accent">
                                            Formule sur mesure
                                        </span>
                                    </div>
                                    <p className="text-sm text-ink-600 leading-relaxed mb-4">
                                        rh_manager fonctionne par défaut{" "}
                                        <strong>en mode cloud</strong> géré et
                                        sécurisé. Mais il peut aussi être{" "}
                                        <strong>
                                            installé directement sur
                                            l'infrastructure réseau de votre
                                            entreprise
                                        </strong>{" "}
                                        — en local, sur vos propres serveurs,
                                        pour une{" "}
                                        <strong>
                                            maîtrise et une autonomie totales
                                        </strong>{" "}
                                        de vos données RH sensibles.
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <span className="tag inline-flex items-center gap-1.5">
                                            <Cloud className="h-3.5 w-3.5 text-accent-600" />
                                            Cloud managé
                                        </span>
                                        <span className="tag inline-flex items-center gap-1.5">
                                            <Server className="h-3.5 w-3.5 text-accent-600" />
                                            On-premise / réseau local
                                        </span>
                                        <span className="tag inline-flex items-center gap-1.5">
                                            <Network className="h-3.5 w-3.5 text-accent-600" />
                                            Données 100 % chez vous
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ===== Récapitulatif sticky ===== */}
                    <div>
                        <div className="lg:sticky lg:top-24 panel p-6">
                            <div className="flex items-center gap-2 mb-5">
                                <Check className="h-4 w-4 text-accent-600" />
                                <span className="label-micro !mb-0">
                                    Récapitulatif
                                </span>
                            </div>

                            <div className="space-y-3">
                                <RecapRow
                                    label="Formule"
                                    value={
                                        formule === "forfait"
                                            ? "Forfait illimité"
                                            : formule === "par_employe"
                                              ? `Par employé · ${palier} max`
                                              : "Sur mesure (local)"
                                    }
                                />
                                {formule !== "sur_mesure" && (
                                    <>
                                        <RecapRow
                                            label="Durée"
                                            value={`${mois} mois`}
                                            small
                                        />
                                        {sim.offerts > 0 && (
                                            <RecapRow
                                                label="Mois offerts"
                                                value={`+${sim.offerts}`}
                                                small
                                            />
                                        )}
                                        <RecapRow
                                            label="Tarif mensuel"
                                            value={formatFCFA(sim.mensuel)}
                                            small
                                        />
                                        <RecapRow
                                            label="Méthode"
                                            value={
                                                method === "paypal"
                                                    ? "Carte bancaire"
                                                    : "Virement bancaire"
                                            }
                                            small
                                        />
                                    </>
                                )}
                            </div>

                            <div className="border-t border-ink-200 pt-4 mt-4">
                                <div className="flex items-baseline justify-between">
                                    <span className="text-[11px] uppercase tracking-wider font-semibold text-ink-500">
                                        {sim.surDevis
                                            ? "Tarif"
                                            : "Total à régler"}
                                    </span>
                                    <span className="font-display text-2xl text-ink-900 tabular-nums">
                                        {sim.surDevis
                                            ? "Sur devis"
                                            : formatFCFA(sim.total)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2">
                                {sim.surDevis ? (
                                    <Link
                                        to="/signup"
                                        className="btn-accent w-full inline-flex items-center justify-center"
                                    >
                                        Demander un devis
                                        <ArrowRight className="h-4 w-4 ml-2" />
                                    </Link>
                                ) : (
                                    <Link
                                        to="/signup"
                                        className="btn-accent w-full inline-flex items-center justify-center"
                                    >
                                        {method === "paypal"
                                            ? "Payer par carte"
                                            : "Procéder au virement"}
                                        <ArrowRight className="h-4 w-4 ml-2" />
                                    </Link>
                                )}
                                <Link
                                    to="/modules"
                                    className="btn-outline w-full inline-flex items-center justify-center"
                                >
                                    Voir les modules
                                </Link>
                            </div>

                            <div className="mt-5 pt-5 border-t border-ink-200 space-y-2 text-[11px] text-ink-500">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                    Paiement sécurisé
                                </div>
                                <div className="flex items-center gap-2">
                                    <Globe className="h-3.5 w-3.5 text-blue-600" />
                                    Conversion EUR au taux BCEAO
                                </div>
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-3.5 w-3.5 text-accent-600" />
                                    Accès immédiat après confirmation
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-12 text-center text-sm text-ink-500">
                    Période d'essai gratuite disponible. Aucun moyen de paiement
                    requis pour tester.
                </div>
            </div>
        </section>
    );
}

function FormuleCard({
    active,
    onClick,
    Icon,
    title,
    subtitle,
    hint,
}: {
    active: boolean;
    onClick: () => void;
    Icon: any;
    title: string;
    subtitle: string;
    hint: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`panel panel-hover text-left p-5 transition-all ${
                active
                    ? "border-accent-500 ring-1 ring-accent-500 shadow-raise"
                    : ""
            }`}
        >
            <div className="flex items-center justify-between mb-3">
                <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center border border-ink-200 shadow-flat ${
                        active ? "bg-accent-50" : "bg-ink-50"
                    }`}
                >
                    <Icon className="h-5 w-5 text-accent-600" />
                </div>
                {active && (
                    <span className="h-6 w-6 rounded-full bg-accent-500 flex items-center justify-center">
                        <Check
                            className="h-3.5 w-3.5 text-white"
                            strokeWidth={3}
                        />
                    </span>
                )}
            </div>
            <div className="font-display text-lg text-ink-900">{title}</div>
            <div className="text-xs text-ink-500 mt-0.5">{subtitle}</div>
            <div className="text-xs font-mono font-semibold text-ink-700 mt-2">
                {hint}
            </div>
        </button>
    );
}

function SelectTile({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`panel panel-hover relative flex flex-col items-center text-center p-4 transition-all ${
                active
                    ? "border-accent-500 ring-1 ring-accent-500 shadow-raise"
                    : ""
            }`}
        >
            {active && (
                <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-accent-500 flex items-center justify-center">
                    <Check className="h-3 w-3 text-white" strokeWidth={3} />
                </span>
            )}
            {children}
        </button>
    );
}

function MethodTile({
    active,
    onClick,
    Icon,
    title,
    subtitle,
}: {
    active: boolean;
    onClick: () => void;
    Icon: any;
    title: string;
    subtitle: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`panel panel-hover text-left p-4 flex items-center gap-3 transition-all ${
                active
                    ? "border-accent-500 ring-1 ring-accent-500 shadow-raise"
                    : ""
            }`}
        >
            <div className="h-10 w-10 rounded-lg bg-ink-50 border border-ink-200 flex items-center justify-center shadow-flat shrink-0">
                <Icon className="h-5 w-5 text-accent-600" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-ink-900">{title}</div>
                <div className="text-xs text-ink-500">{subtitle}</div>
            </div>
            {active && (
                <span className="h-5 w-5 rounded-full bg-accent-500 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3 text-white" strokeWidth={3} />
                </span>
            )}
        </button>
    );
}

function RecapRow({
    label,
    value,
    small,
}: {
    label: string;
    value: string;
    small?: boolean;
}) {
    return (
        <div className="flex items-baseline justify-between">
            <span
                className={`uppercase tracking-wider font-semibold text-ink-500 ${
                    small ? "text-[10px]" : "text-[11px]"
                }`}
            >
                {label}
            </span>
            <span
                className={`font-semibold tabular-nums text-ink-900 ${
                    small ? "text-xs" : "text-sm"
                }`}
            >
                {value}
            </span>
        </div>
    );
}
