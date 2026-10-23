import React, { useEffect, useState } from "react"
import { Mail, ShieldCheck, Loader2, AlertCircle, CheckCircle2, RotateCcw } from "lucide-react"
import { authRequestEmailCode, authVerifyEmailCode } from "@/lib/api"
import { EmailCodeInput } from "@/components/email_code_input"

interface EmailVerificationProps {
  email: string
  /** Token renvoye  apres verification (null = non verifie) */
  verificationToken: string | null
  onVerified: (token: string) => void
}

export function EmailVerification({ email, verificationToken, onVerified }: EmailVerificationProps) {
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)

  // Compte a rebours base sur expires_in_seconds renvoye 
  useEffect(() => {
    if (secondsLeft <= 0) return
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [secondsLeft])

  const requestCode = async () => {
    setIsSending(true)
    setError(null)
    try {
      const res = await authRequestEmailCode(email.trim())
      setCodeSent(true)
      setCode("")
      setSecondsLeft(res.expires_in_seconds)
    } catch (e: any) {
      setError(e.message || "Impossible d'envoyer le code")
    } finally {
      setIsSending(false)
    }
  }

  const verifyCode = async (value: string) => {
    setIsVerifying(true)
    setError(null)
    try {
      const res = await authVerifyEmailCode(email.trim(), value)
      onVerified(res.verification_token)
    } catch (e: any) {
      setError(e.message || "Code invalide")
    } finally {
      setIsVerifying(false)
    }
  }

  const mmss = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

  // ── Etat verifie ────────────────────────────────────────────────
  if (verificationToken) {
    return (
      <div className="panel p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink-800">Email verifie</p>
            <p className="text-xs text-ink-500 break-all">{email}</p>
          </div>
          <span className="tag-success ml-auto">
            <CheckCircle2 className="w-3 h-3" />
            Valide
          </span>
        </div>
      </div>
    )
  }

  // ── Etat non verifie ───────────────────────────────────────────
  return (
    <div className="panel-accent p-4">
      <div className="flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-ink-800">Verification de l&apos;email</p>
          <p className="text-xs text-ink-500 mt-1">
            Un code a 6 chiffres est envoye a votre adresse. La verification est obligatoire pour
            continuer l&apos;inscription.
          </p>

          {!codeSent ? (
            <button
              type="button"
              onClick={requestCode}
              disabled={isSending || !email.trim()}
              className="btn-accent h-9 text-xs mt-4 disabled:opacity-50"
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              Envoyer le code de verification
            </button>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-xs text-ink-600">
                Code envoye a <strong className="text-ink-900 break-all">{email}</strong>
              </p>

              <EmailCodeInput
                value={code}
                onChange={setCode}
                onComplete={verifyCode}
                disabled={isVerifying}
                hasError={!!error}
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => verifyCode(code)}
                  disabled={isVerifying || code.length !== 6}
                  className="btn-primary h-9 text-xs disabled:opacity-50"
                >
                  {isVerifying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Verifier le code
                </button>

                <button
                  type="button"
                  onClick={requestCode}
                  disabled={isSending || secondsLeft > 0}
                  className="btn-outline h-9 text-xs disabled:opacity-40"
                >
                  <RotateCcw className="w-3 h-3" />
                  Renvoyer un code
                </button>

                {secondsLeft > 0 && (
                  <span className="text-xs font-mono text-ink-500">Expire dans {mmss(secondsLeft)}</span>
                )}
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs text-danger mt-3 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}