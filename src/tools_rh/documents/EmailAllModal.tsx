import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Mail, Send, Loader2 } from 'lucide-react';
import { Button } from '@/tools_rh/components/ui/custom-button';
import { Input, Field, Textarea } from '@/tools_rh/components/ui/form-elements';
interface EmailAllModalProps {
  onClose: () => void;
  onSend: (subject: string, body: string, files: File[]) => Promise<void>;
}
export function EmailAllModal({ onClose, onSend }: EmailAllModalProps) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSend(subject, body, files);
      onClose();
    } finally {
      setSending(false);
    }
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-accent-600" />
            <h2 className="font-serif text-xl text-ink-900">
              Envoyer à tous les employés
            </h2>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100">
            
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <Field label="Sujet" required>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required />
            
          </Field>
          <Field label="Message" required>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[140px]"
              required />
            
          </Field>
          <Field label="Pièces jointes (optionnel)">
            <input
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="text-sm" />
            
            {files.length > 0 &&
            <p className="text-xs text-ink-500 mt-1">
                {files.length} fichier(s) sélectionné(s)
              </p>
            }
          </Field>
          <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={sending}>
              
              Annuler
            </Button>
            <Button type="submit" variant="accent" disabled={sending}>
              {sending ?
              <Loader2 className="h-4 w-4 animate-spin" /> :

              <Send className="h-4 w-4" />
              }
              Envoyer
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}