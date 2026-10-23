import React, { useState, useEffect, useCallback } from "react"
import { 
  Building2, Mail, Phone, Globe, MapPin, Lock, Shield, Wifi, 
  Check, ChevronRight, ChevronLeft, Eye, EyeOff, Crosshair, 
  Plus, X, AlertCircle, CheckCircle2, Loader2, FileText, Info, ExternalLink
} from "lucide-react"
import { authRegister } from "@/lib/api"
import { EmailVerification } from "@/components/email_verification"   // ← AJOUT 1
import { lazy, Suspense } from "react"

const MapComponent = lazy(() => import("@/components/register_map"))
// Dynamic import for Leaflet (no SSR)

interface FormData {
  // Step 1: Basic Info
  nom: string
  secteur: string
  email_contact: string
  telephone: string
  adresse: string
  site_web: string
  description: string
  verification_token: string | null   // ← AJOUT 2
  // Step 2: Security
  password: string
  confirmPassword: string
  secret_phrase: string
  // Step 3: Location
  siege_lat: number | null
  siege_lon: number | null

}

const SECTORS = [
  "Technologies", "Finance & Banque", "Sante", "Education",
  "Commerce & Retail", "Industrie", "Services",
  "Transport & Logistique", "Immobilier", "Autre"
]

const STEPS = [
  { id: 1, title: "Informations", icon: Building2, description: "Identite de l'entreprise" },
  { id: 2, title: "Securite", icon: Shield, description: "Mot de passe et phrase secrete" },
  { id: 3, title: "Localisation", icon: MapPin, description: "Position du siege social" },
  { id: 4, title: "Confirmation", icon: Check, description: "Verification finale" }
]

export default function RegisterPage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showSecretPhrase, setShowSecretPhrase] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [geoPermission, setGeoPermission] = useState<"prompt" | "granted" | "denied">("prompt")
  const [isLoadingLocation, setIsLoadingLocation] = useState(false)
  
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<any>(null) // pour afficher les clés etc.

  const [formData, setFormData] = useState<FormData>({
    nom: "", secteur: "", email_contact: "", telephone: "", adresse: "",
    site_web: "", description: "", password: "", confirmPassword: "",
    secret_phrase: "", siege_lat: null, siege_lon: null,
    verification_token: null,
  })



  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const requestGeolocation = useCallback(() => {
    setIsLoadingLocation(true)
    if (!navigator.geolocation) {
      setGeoPermission("denied")
      setIsLoadingLocation(false)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateField("siege_lat", position.coords.latitude)
        updateField("siege_lon", position.coords.longitude)
        setGeoPermission("granted")
        setIsLoadingLocation(false)
      },
      () => {
        setGeoPermission("denied")
        setIsLoadingLocation(false)
      },
      { enableHighAccuracy: true }
    )
  }, [])

  const handleMapClick = (lat: number, lng: number) => {
    updateField("siege_lat", lat)
    updateField("siege_lon", lng)
  }

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {}
    switch (step) {
      case 1:
        if (!formData.nom.trim()) newErrors.nom = "Nom requis"
        if (!formData.email_contact.trim()) newErrors.email_contact = "Email requis"
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email_contact)) newErrors.email_contact = "Email invalide"
        // ← AJOUT 4 : verification email obligatoire pour continuer
        if (!formData.verification_token) newErrors.verification_token = "Verifiez votre email avec le code recu pour continuer"
        break
      case 2:
        if (!formData.password) newErrors.password = "Mot de passe requis"
        else if (formData.password.length < 6) newErrors.password = "Minimum 6 caracteres"
        if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Les mots de passe ne correspondent pas"
        if (!formData.secret_phrase) newErrors.secret_phrase = "Phrase secrete requise"
        else if (formData.secret_phrase.length < 8) newErrors.secret_phrase = "Minimum 8 caracteres"
        break
      case 3: break
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    if (validateStep(currentStep)) setCurrentStep(prev => Math.min(prev + 1, 4))
  }

  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1))

  const handleSubmit = async () => {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      const result = await authRegister({
        nom: formData.nom.trim(),
        secteur: formData.secteur,
        email_contact: formData.email_contact.trim(),
        telephone: formData.telephone,
        adresse: formData.adresse,
        site_web: formData.site_web,
        description: formData.description,
        password: formData.password,
        secret_phrase: formData.secret_phrase,
        verification_token: formData.verification_token as string,
        siege_lat: formData.siege_lat,
        siege_lon: formData.siege_lon,
      })
      // Stocke les clés de récupération pour les afficher
      setSubmitSuccess(result)
      // Ici tu pourrais rediriger vers une page de succès ou afficher une modale
    } catch (error: any) {
      setSubmitError(error.message || "Erreur lors de l'inscription")
    } finally {
      setIsSubmitting(false)
    }
  }

  const passwordStrength = (pwd: string): { score: number; label: string; color: string } => {
    let score = 0
    if (pwd.length >= 6) score++
    if (pwd.length >= 10) score++
    if (/[A-Z]/.test(pwd)) score++
    if (/[0-9]/.test(pwd)) score++
    if (/[^A-Za-z0-9]/.test(pwd)) score++
    if (score <= 1) return { score, label: "Faible", color: "bg-danger" }
    if (score <= 2) return { score, label: "Moyen", color: "bg-warn" }
    if (score <= 3) return { score, label: "Bon", color: "bg-accent-500" }
    return { score, label: "Excellent", color: "bg-success" }
  }

  const strength = passwordStrength(formData.password)

  // Si l'inscription a réussi, on peut afficher les clés de récupération
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white p-8 rounded-xl border border-ink-200 shadow-sm">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-full bg-success mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-serif text-ink-900 mt-4">Inscription réussie</h2>
            <p className="text-ink-500 mt-2">Conservez précieusement ces clés de récupération :</p>
          </div>
          <div className="bg-ink-50 rounded-lg p-4 mb-6">
            <ul className="list-disc list-inside space-y-1 text-sm font-mono text-ink-800">
              {submitSuccess.recovery_keys.map((key: string, i: number) => (
                <li key={i}>{key}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-3 text-sm text-ink-600">
            <p>Email RH : <strong className="text-ink-900">{submitSuccess.rh_email}</strong></p>
            <p>Slug entreprise : <strong className="text-ink-900">{submitSuccess.slug}</strong></p>
            <p>URL de connexion : <a href={submitSuccess.urls.login} className="text-accent-600 underline">espace employé</a></p>
          </div>
          <p className="text-xs text-danger mt-4"> Ces clés ne seront plus affichées. Téléchargez votre clé Fernet depuis votre espace.</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="btn-primary w-full mt-6"
          >
            Accéder à la connexion
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-paper flex">
      {/* Left sidebar - Steps */}
      <div className="hidden lg:flex w-80 bg-white border-r border-ink-200 flex-col">
        <div className="p-6 border-b border-ink-200">
          <h1 className="font-serif text-2xl text-ink-900">Inscription</h1>
          <p className="text-sm text-ink-500 mt-1">Creez votre espace RH</p>
        </div>

        <div className="flex-1 p-6">
          <nav className="space-y-2">
            {STEPS.map((step, index) => {
              const Icon = step.icon
              const isActive = currentStep === step.id
              const isCompleted = currentStep > step.id

              return (
                <button
                  key={step.id}
                  onClick={() => {
                    if (isCompleted || (step.id === currentStep)) {
                      setCurrentStep(step.id)
                    }
                  }}
                  disabled={!isCompleted && step.id !== currentStep}
                  className={`
                    w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all
                    ${isActive ? "bg-accent-50 border border-accent-300" : ""}
                    ${isCompleted ? "hover:bg-ink-50 cursor-pointer" : ""}
                    ${!isActive && !isCompleted ? "opacity-50 cursor-not-allowed" : ""}
                  `}
                >
                  <div className={`
                    w-10 h-10 rounded-lg flex items-center justify-center
                    ${isCompleted ? "bg-success text-white" : ""}
                    ${isActive ? "bg-accent-400 text-ink-900" : ""}
                    ${!isActive && !isCompleted ? "bg-ink-100 text-ink-400" : ""}
                  `}>
                    {isCompleted ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${isActive ? "text-ink-900" : "text-ink-600"}`}>
                      {step.title}
                    </p>
                    <p className="text-xs text-ink-400 truncate">{step.description}</p>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className={`
                      absolute left-[42px] top-[60px] w-0.5 h-4
                      ${isCompleted ? "bg-success" : "bg-ink-200"}
                    `} />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="p-6 border-t border-ink-200">
          <div className="panel-accent p-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-ink-800">Securite renforcee</p>
                <p className="text-xs text-ink-500 mt-1">
                  Vos donnees sont chiffrees et protegees par une phrase secrete unique.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Mobile header */}
        <div className="lg:hidden p-4 bg-white border-b border-ink-200">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-xl text-ink-900">Inscription</h1>
            <span className="tag-accent">Etape {currentStep}/4</span>
          </div>
          <div className="flex gap-1 mt-3">
            {STEPS.map(step => (
              <div 
                key={step.id}
                className={`h-1 flex-1 rounded-full ${
                  step.id <= currentStep ? "bg-accent-400" : "bg-ink-200"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Form content */}
        <div className="flex-1 overflow-auto p-6 lg:p-10">
          <div className="max-w-2xl mx-auto">

            {/*  Bloc d'erreur global */}
            {submitError && (
              <div className="mb-6 p-4 bg-red-50 border border-danger rounded-lg flex items-center gap-3 text-danger text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{submitError}</span>
                <button onClick={() => setSubmitError(null)} className="ml-auto btn-ghost h-8 w-8 p-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <div className="animate-slide-up">
                <div className="mb-8">
                  <h2 className="section-title section-rule">Informations de l&apos;entreprise</h2>
                  <p className="text-ink-500">
                    Renseignez les informations de base de votre entreprise.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="label-base">
                      Nom de l&apos;entreprise <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                      <input
                        type="text"
                        value={formData.nom}
                        onChange={(e) => updateField("nom", e.target.value)}
                        className={`input-base pl-11 ${errors.nom ? "border-danger" : ""}`}
                        placeholder="Ma Societe SAS"
                      />
                    </div>
                    {errors.nom && <p className="text-xs text-danger mt-1">{errors.nom}</p>}
                  </div>

                  <div>
                    <label className="label-base">Secteur d&apos;activite</label>
                    <select
                      value={formData.secteur}
                      onChange={(e) => updateField("secteur", e.target.value)}
                      className="input-base"
                    >
                      <option value="">Selectionnez un secteur</option>
                      {SECTORS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="label-base">
                        Email de contact <span className="text-danger">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                        <input
                          type="email"
                          value={formData.email_contact}
                          // ← AJOUT 3 : changer l'email invalide le token → re-verification obligatoire
                          onChange={(e) => {
                            updateField("email_contact", e.target.value)
                            updateField("verification_token", null)
                          }}
                          className={`input-base pl-11 ${errors.email_contact ? "border-danger" : ""}`}
                          placeholder="contact@entreprise.com"
                        />
                      </div>
                      {errors.email_contact && <p className="text-xs text-danger mt-1">{errors.email_contact}</p>}
                    </div>

                    <div>
                      <label className="label-base">Telephone</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                        <input
                          type="tel"
                          value={formData.telephone}
                          onChange={(e) => updateField("telephone", e.target.value)}
                          className="input-base pl-11"
                          placeholder="+33 1 23 45 67 89"
                        />
                      </div>
                    </div>
                  </div>

                  {/* ← AJOUT 3 (suite) : bloc de verification email */}
                  <EmailVerification
                    email={formData.email_contact}
                    verificationToken={formData.verification_token}
                    onVerified={(token) => updateField("verification_token", token)}
                  />
                  {errors.verification_token && (
                    <p className="text-xs text-danger">{errors.verification_token}</p>
                  )}

                  <div>
                    <label className="label-base">Adresse du siege</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-5 h-5 text-ink-400" />
                      <input
                        type="text"
                        value={formData.adresse}
                        onChange={(e) => updateField("adresse", e.target.value)}
                        className="input-base pl-11"
                        placeholder="123 Rue de la Paix, 75001 Paris"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-base">Site web</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                      <input
                        type="url"
                        value={formData.site_web}
                        onChange={(e) => updateField("site_web", e.target.value)}
                        className="input-base pl-11"
                        placeholder="https://www.entreprise.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-base">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      className="input-base min-h-[100px] py-2.5"
                      placeholder="Decrivez brievement votre activite..."
                      rows={4}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Security */}
            {currentStep === 2 && (
              <div className="animate-slide-up">
                <div className="mb-8">
                  <h2 className="section-title section-rule">Securite du compte</h2>
                  <p className="text-ink-500">
                    Definissez un mot de passe fort et une phrase secrete pour les actions sensibles.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="label-base">
                      Mot de passe <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={(e) => updateField("password", e.target.value)}
                        className={`input-base pl-11 pr-11 ${errors.password ? "border-danger" : ""}`}
                        placeholder="Minimum 6 caracteres"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.password && <p className="text-xs text-danger mt-1">{errors.password}</p>}
                    {formData.password && (
                      <div className="mt-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-ink-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${strength.color} transition-all`}
                              style={{ width: `${(strength.score / 5) * 100}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-ink-600">{strength.label}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="label-base">
                      Confirmer le mot de passe <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={(e) => updateField("confirmPassword", e.target.value)}
                        className={`input-base pl-11 pr-11 ${errors.confirmPassword ? "border-danger" : ""}`}
                        placeholder="Retapez votre mot de passe"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="text-xs text-danger mt-1">{errors.confirmPassword}</p>}
                    {formData.confirmPassword && formData.password === formData.confirmPassword && (
                      <p className="text-xs text-success mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Les mots de passe correspondent
                      </p>
                    )}
                  </div>

                  <div className="divider-y" />

                  <div className="panel-accent p-4 mb-4">
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-ink-800">Phrase secrete</p>
                        <p className="text-xs text-ink-500 mt-1">
                          Cette phrase sera requise pour les actions sensibles comme la gestion des IPs, 
                          la rotation des cles de chiffrement ou la reinitialisation du mot de passe.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="label-base">
                      Phrase secrete <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                      <input
                        type={showSecretPhrase ? "text" : "password"}
                        value={formData.secret_phrase}
                        onChange={(e) => updateField("secret_phrase", e.target.value)}
                        className={`input-base pl-11 pr-11 ${errors.secret_phrase ? "border-danger" : ""}`}
                        placeholder="Une phrase memorable et unique (min. 8 caracteres)"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecretPhrase(!showSecretPhrase)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600"
                      >
                        {showSecretPhrase ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.secret_phrase && <p className="text-xs text-danger mt-1">{errors.secret_phrase}</p>}
                    <p className="text-xs text-ink-400 mt-1">
                      Exemple: &quot;Le soleil brille sur les montagnes enneigees&quot;
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Location */}
            {currentStep === 3 && (
              <div className="animate-slide-up">
                <div className="mb-8">
                  <h2 className="section-title section-rule">Localisation du siege</h2>
                  <p className="text-ink-500">
                    Indiquez la position geographique de votre siege social pour le pointage geolocalise.
                  </p>
                </div>

                <div className="space-y-5">
                  {/* Info about 40km domain */}
                  <div className="panel-accent p-4">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-ink-800">Reference du pointage</p>
                        <p className="text-xs text-ink-600 mt-1">
                          La position de votre siege sert de point de reference pour le pointage
                          geolocalise de vos employes.
                        </p>
                      </div>
                    </div>
                  </div>
                  {/* Geolocation buttons */}
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={requestGeolocation}
                      disabled={isLoadingLocation}
                      className="btn-accent"
                    >
                      {isLoadingLocation ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Crosshair className="w-4 h-4" />
                      )}
                      Utiliser ma position actuelle
                    </button>

                    {geoPermission === "granted" && (
                      <span className="tag-success">
                        <CheckCircle2 className="w-3 h-3" />
                        Geolocalisation activee
                      </span>
                    )}
                    {geoPermission === "denied" && (
                      <span className="tag-danger">
                        <AlertCircle className="w-3 h-3" />
                        Geolocalisation refusee
                      </span>
                    )}
                  </div>

                  {/* Map */}
                  <div className="panel p-4">
                    <p className="text-sm text-ink-600 mb-3">
                      Cliquez sur la carte pour selectionner manuellement l&apos;emplacement:
                    </p>
                    <Suspense fallback={
                      <div className="h-[300px] rounded-lg bg-ink-100 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-ink-400" />
                      </div>
                    }>
                      <MapComponent lat={formData.siege_lat} lng={formData.siege_lon} onMapClick={handleMapClick} />
                    </Suspense>
                  </div>

                  {/* Coordinates display */}
                  {(formData.siege_lat && formData.siege_lon) && (
                    <div className="panel p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-accent-100 flex items-center justify-center">
                          <MapPin className="w-5 h-5 text-accent-600" />
                        </div>
                        <div>
                          <p className="text-xs text-ink-500">Coordonnees selectionnees</p>
                          <p className="text-sm font-mono font-medium text-ink-800">
                            {formData.siege_lat.toFixed(6)}, {formData.siege_lon.toFixed(6)}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            updateField("siege_lat", null)
                            updateField("siege_lon", null)
                          }}
                          className="ml-auto btn-ghost h-8 px-2"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}


            {/* Step 4: Confirmation */}
            {currentStep === 4 && (
              <div className="animate-slide-up">
                <div className="mb-8">
                  <h2 className="section-title section-rule">Confirmation</h2>
                  <p className="text-ink-500">
                    Verifiez vos informations avant de finaliser l&apos;inscription.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Summary panels */}
                  <div className="panel p-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Building2 className="w-5 h-5 text-accent-600" />
                      <p className="font-semibold text-ink-800">Informations entreprise</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-ink-400">Nom</dt>
                        <dd className="font-medium text-ink-800">{formData.nom || "-"}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-400">Secteur</dt>
                        <dd className="font-medium text-ink-800">{formData.secteur || "-"}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-400">Email</dt>
                        {/* ← AJOUT 6 : rappel du statut de verification */}
                        <dd className="font-medium text-ink-800 flex items-center gap-1.5">
                          <span className="break-all">{formData.email_contact || "-"}</span>
                          {formData.verification_token && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-400">Telephone</dt>
                        <dd className="font-medium text-ink-800">{formData.telephone || "-"}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="panel p-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Shield className="w-5 h-5 text-accent-600" />
                      <p className="font-semibold text-ink-800">Securite</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tag-success">
                        <CheckCircle2 className="w-3 h-3" />
                        Mot de passe defini
                      </span>
                      <span className="tag-success">
                        <CheckCircle2 className="w-3 h-3" />
                        Phrase secrete definie
                      </span>
                    </div>
                  </div>

                  <div className="panel p-4">
                    <div className="flex items-center gap-3 mb-4">
                      <MapPin className="w-5 h-5 text-accent-600" />
                      <p className="font-semibold text-ink-800">Localisation</p>
                    </div>
                    {formData.siege_lat && formData.siege_lon ? (
                      <div className="flex items-center gap-2">
                        <span className="tag-success">
                          <CheckCircle2 className="w-3 h-3" />
                          Coordonnees definies
                        </span>
                        <span className="text-xs font-mono text-ink-500">
                          {formData.siege_lat.toFixed(4)}, {formData.siege_lon.toFixed(4)}
                        </span>
                      </div>
                    ) : (
                      <span className="tag">Non defini (optionnel)</span>
                    )}
                  </div>
                  <div className="panel-accent p-4">
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-ink-800">Alerte de connexion</p>
                        <p className="text-xs text-ink-600 mt-1">
                          Vous recevrez un email a chaque connexion depuis un appareil que nous ne
                          reconnaissons pas. Aucun acces n&apos;est bloque.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="panel-accent p-4">
                    <div className="flex items-start gap-3">
                      <FileText className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-ink-800">Apres l&apos;inscription</p>
                        <p className="text-xs text-ink-500 mt-1">
                          Vous recevrez par email vos cles de recuperation (8 cles a usage unique) 
                          et pourrez telecharger votre cle de chiffrement Fernet une seule fois. 
                          Conservez ces elements precieusement.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer navigation */}
        <div className="p-6 bg-white border-t border-ink-200">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className="btn-ghost disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
              Precedent
            </button>

            {currentStep < 4 ? (
              <button onClick={nextStep} className="btn-accent">
                Suivant
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="btn-primary"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creation en cours...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Creer mon compte
                  </>
                )}
              </button>
            )}
          </div>

          {submitError && (
            <div className="mt-3 flex items-center gap-2 text-danger text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}