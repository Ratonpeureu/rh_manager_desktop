import React, { useState } from "react";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import { AppDataProvider } from "./contexts/AppDataContext";
import { CallProvider } from "./contexts/CallContext";
import { Dashboard } from "./pages/Dashboard";
import { BulletinsPage } from "./pages/Bulletins";
import { Demandes } from "./pages/Demandes";
import { Formulaires } from "./pages/Formulaires";
import { FormFill } from "./pages/FormFill";
import { Messagerie } from "./pages/Messagerie";
import { Pointages } from "./pages/Pointages";
import { Reunions } from "./pages/Reunions";
import { Profil } from "./pages/Profil";
import { useFetch } from "./lib/useFetch";
import {
    LayoutDashboard,
    Clock,
    FileText,
    FileSpreadsheet,
    Wallet,
    Mail,
    Video,
    User,
    ChevronRight,
    CheckCircle2,
} from "lucide-react";

type Page =
    | "dashboard"
    | "pointages"
    | "bulletins"
    | "demandes"
    | "formulaires"
    | "messagerie"
    | "reunions"
    | "profil";

export function DemoEmpApp() {
    // Navigation interne via state (PAS de Router — on est déjà dans le routeur parent)
    const [page, setPage] = useState<Page>("dashboard");
    // formId : id du formulaire ouvert dans FormFill (null = liste des formulaires)
    const [formId, setFormId] = useState<string | null>(null);

    return (
        <AuthProvider>
            <ToastProvider>
                <AppDataProvider>
                    <CallProvider>
                        <div className="min-h-screen bg-paper-plain selection:bg-accent-400 selection:text-ink-950 font-sans text-ink-800">
                            <section
                                id="demo"
                                className="max-w-[1400px] mx-auto px-4 sm:px-6 pb-32"
                            >
                                <div className="mb-8 flex items-center justify-between">
                                    <div>
                                        <h2 className="font-display text-3xl text-ink-900">
                                            Démo en direct
                                        </h2>
                                        <p className="text-sm text-ink-500 mt-1">
                                            Interagissez avec l'espace employé
                                            comme si vous y étiez. Les données
                                            sont fictives.
                                        </p>
                                    </div>
                                    <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                                        <CheckCircle2 className="w-4 h-4" />{" "}
                                        Mode Démo Actif
                                    </div>
                                </div>

                                {/* THE EMBEDDED APP */}
                                <div className="rounded-2xl border border-ink-200 bg-ink-50 shadow-raise-lg overflow-hidden flex flex-col md:flex-row h-[800px]">
                                    {/* Sidebar */}
                                    <aside className="w-full md:w-64 bg-white border-r border-ink-200 shrink-0 flex flex-col">
                                        <div className="p-5 border-b border-ink-150">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-10 h-10 rounded-xl flex items-center justify-center text-ink-900 text-lg font-black shadow-raise"
                                                    style={{
                                                        background:
                                                            "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                                                    }}
                                                >
                                                    FD
                                                </div>
                                                <div>
                                                    <div className="text-sm font-bold text-ink-900">
                                                        Fatou Diop
                                                    </div>
                                                    <div className="text-[11px] text-ink-500">
                                                        Espace Employé
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <nav className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1">
                                            <NavItem
                                                icon={LayoutDashboard}
                                                label="Tableau de bord"
                                                active={page === "dashboard"}
                                                onClick={() => {
                                                    setPage("dashboard");
                                                    setFormId(null);
                                                }}
                                            />
                                            <NavItem
                                                icon={Clock}
                                                label="Pointages & HS"
                                                active={page === "pointages"}
                                                onClick={() => {
                                                    setPage("pointages");
                                                    setFormId(null);
                                                }}
                                            />
                                            <NavItem
                                                icon={Wallet}
                                                label="Rémunération"
                                                active={page === "bulletins"}
                                                onClick={() => {
                                                    setPage("bulletins");
                                                    setFormId(null);
                                                }}
                                            />
                                            <NavItem
                                                icon={FileText}
                                                label="Demandes"
                                                active={page === "demandes"}
                                                onClick={() => {
                                                    setPage("demandes");
                                                    setFormId(null);
                                                }}
                                            />
                                            <NavItem
                                                icon={FileSpreadsheet}
                                                label="Formulaires"
                                                active={page === "formulaires"}
                                                onClick={() => {
                                                    setPage("formulaires");
                                                    setFormId(null);
                                                }}
                                            />
                                            <NavItem
                                                icon={Mail}
                                                label="Messagerie"
                                                active={page === "messagerie"}
                                                onClick={() => {
                                                    setPage("messagerie");
                                                    setFormId(null);
                                                }}
                                            />
                                            <NavItem
                                                icon={Video}
                                                label="Réunions"
                                                active={page === "reunions"}
                                                onClick={() => {
                                                    setPage("reunions");
                                                    setFormId(null);
                                                }}
                                            />
                                        </nav>

                                        <div className="p-3 border-t border-ink-150">
                                            <NavItem
                                                icon={User}
                                                label="Mon Profil"
                                                active={page === "profil"}
                                                onClick={() => {
                                                    setPage("profil");
                                                    setFormId(null);
                                                }}
                                            />
                                        </div>
                                    </aside>

                                    {/* Main Content Area */}
                                    <main className="flex-1 min-h-0 min-w-0 overflow-y-auto bg-paper-plain relative">
                                        <div className="p-6 md:p-8 max-w-5xl mx-auto">
                                            {page === "dashboard" && (
                                                <Dashboard
                                                    onNavigate={(k) => {
                                                        setPage(k as Page);
                                                        setFormId(null);
                                                    }}
                                                    onOpenForm={() => {
                                                        setPage("formulaires");
                                                        setFormId(null);
                                                    }}
                                                />
                                            )}
                                            {page === "pointages" && (
                                                <Pointages />
                                            )}
                                            {page === "bulletins" && (
                                                <BulletinsPage />
                                            )}
                                            {page === "demandes" && (
                                                <Demandes />
                                            )}
                                            {page === "formulaires" && (
                                                <FormulairesView
                                                    formId={formId}
                                                    onOpen={(id) =>
                                                        setFormId(id)
                                                    }
                                                    onBack={() =>
                                                        setFormId(null)
                                                    }
                                                />
                                            )}
                                            {page === "messagerie" && (
                                                <MessagerieView />
                                            )}
                                            {page === "reunions" && (
                                                <Reunions />
                                            )}
                                            {page === "profil" && <Profil />}
                                        </div>
                                    </main>
                                </div>
                            </section>
                        </div>
                    </CallProvider>
                </AppDataProvider>
            </ToastProvider>
        </AuthProvider>
    );
}

export default DemoEmpApp;

/* ─── SIDEBAR NAV ITEM (bouton, plus de NavLink) ───────────────── */
function NavItem({
    icon: Icon,
    label,
    active,
    onClick,
}: {
    icon: any;
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all text-left ${
                active
                    ? "bg-accent-50/80 text-ink-900 font-bold shadow-flat"
                    : "text-ink-600 font-medium hover:bg-ink-50 hover:text-ink-900"
            }`}
        >
            <Icon
                className={`w-4 h-4 ${active ? "text-accent-600" : "text-ink-400"}`}
                strokeWidth={active ? 2.5 : 2}
            />
            <span className="flex-1">{label}</span>
            {active && <ChevronRight className="w-3.5 h-3.5 text-accent-600" />}
        </button>
    );
}

/* ─── FORMULAIRES : liste OU remplissage, géré par formId ──────── */
function FormulairesView({
    formId,
    onOpen,
    onBack,
}: {
    formId: string | null;
    onOpen: (id: string) => void;
    onBack: () => void;
}) {
    const { data: assignments, loading } = useFetch<any[]>(
        "/forms/pending",
        [],
    );

    if (formId) {
        const assignment = assignments?.find((a) => a.assignment_id === formId);
        if (!assignment) {
            return (
                <div className="p-8 text-center text-ink-500">
                    Chargement ou introuvable...
                </div>
            );
        }
        return (
            <FormFill
                assignment={assignment}
                onBack={onBack}
                onComplete={onBack}
            />
        );
    }

    return (
        <Formulaires
            assignments={assignments || []}
            loading={loading}
            onOpen={(a) => onOpen(a.assignment_id)}
        />
    );
}

/* ─── MESSAGERIE ───────────────────────────────────────────────── */
function MessagerieView() {
    const [key, setKey] = useState(0);
    const { data, loading } = useFetch<any[]>("/emails", []);
    return (
        <Messagerie
            key={key}
            emails={data}
            loading={loading}
            onRefresh={() => setKey((k) => k + 1)}
        />
    );
}
