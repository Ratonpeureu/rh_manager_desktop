import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Check, Loader2, Send } from 'lucide-react';
import { useApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Skeleton } from '../components/Skeleton';
import { tt } from '@/i18n/translate';
type Props = {
  assignment: any;
  onBack: () => void;
  onComplete: (assignmentId: string) => void;
};
export function FormFill({ assignment, onBack, onComplete }: Props) {
  const api = useApi();
  const { slug } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState<any | null>(null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const isAnonymous = assignment.is_anonymous;
  const anonymousToken = isAnonymous ? extractToken(assignment.lien) : null;
  useEffect(() => {
    async function load() {
      try {
        if (isAnonymous && anonymousToken) {
          // In the mock, we route this through api() too so it resolves with fixtures
          const res = await api(`/e/${slug}/forms/anonymous/${anonymousToken}`);
          setForm(res);
        } else {
          const f = await api(`/forms/${assignment.form_id}`);
          setForm(f);
        }
      } catch {
        toast.push('Impossible de charger le formulaire', 'error');
      }
    }
    load();
  }, [api, slug, assignment, isAnonymous, anonymousToken, toast]);
  const setValue = (id: string, v: any) =>
  setValues((prev) => ({
    ...prev,
    [id]: v
  }));
  const required = (form?.fields || []).filter((f: any) => f.required);
  const completedRequired = required.filter((f: any) => {
    const v = values[f.id || f.name];
    if (Array.isArray(v)) return v.length > 0;
    return v !== undefined && v !== '' && v !== null;
  }).length;
  const canSubmit =
  required.length === 0 || completedRequired === required.length;
  const progress = form ?
  Math.min(
    100,
    Math.round(
      Object.keys(values).length /
      Math.max(1, (form.fields || []).length) *
      100
    )
  ) :
  0;
  const submit = async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    try {
      if (isAnonymous && anonymousToken) {
        await api(`/e/${slug}/forms/anonymous/${anonymousToken}/respond`, {
          method: 'POST',
          body: JSON.stringify(values)
        });
      } else {
        await api(`/forms/${assignment.form_id}/respond`, {
          method: 'POST',
          body: JSON.stringify(values)
        });
      }
      setSubmitted(true);
      onComplete(assignment.assignment_id);
    } catch {
      toast.push("Erreur lors de l'envoi", 'error');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={onBack} className="btn-ghost mb-5 -ms-2">
        <ArrowLeft className="w-4 h-4" />{" "}{tt("Retour aux formulaires")}</button>

      {/* Progress */}
      {form && !submitted &&
      <div className="h-[3px] bg-ink-150 rounded-full mb-7 overflow-hidden">
          <div
          className="h-full transition-all duration-300"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #F5C518 0%, #D9A60D 100%)'
          }} />
        
        </div>
      }

      {!form ?
      <div className="space-y-4">
          <Skeleton height="h-9" />
          <Skeleton height="h-5" />
          <Skeleton height="h-32" />
          <Skeleton height="h-32" />
        </div> :
      submitted ?
      <div className="panel-accent p-8 text-center animate-slide-up">
          <div
          className="inline-flex w-14 h-14 rounded-full items-center justify-center mb-4"
          style={{
            background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)'
          }}>
          
            <Check className="w-7 h-7 text-white" strokeWidth={3} />
          </div>
          <h2 className="font-display text-2xl text-ink-900">{tt("Réponse enregistrée")}</h2>
          <p className="text-sm text-ink-500 mt-2">{tt("Merci pour votre participation.")}</p>
          <button onClick={onBack} className="btn-outline mt-5">{tt("Retour aux formulaires")}</button>
        </div> :

      <div className="panel p-7 animate-fade-in">
          <header className="section-rule">
            <h1 className="section-title">{form.name}</h1>
            {form.description &&
          <p className="mt-3 text-sm text-ink-500">{form.description}</p>
          }
          </header>

          <div className="space-y-6">
            {(form.fields || []).map((f: any, i: number) =>
          <FieldRenderer
            key={f.id || f.name || i}
            field={f}
            value={values[f.id || f.name]}
            onChange={(v) => setValue(f.id || f.name, v)} />

          )}
          </div>

          <div className="flex items-center justify-end gap-3 mt-7 pt-5 border-t border-ink-150">
            <span className="text-xs text-ink-500">
              {completedRequired}/{required.length} champ
              {required.length > 1 ? 's' : ''} requis
            </span>
            <button
            onClick={submit}
            disabled={!canSubmit || submitting}
            className="btn-accent min-w-[140px]">
            
              {submitting ?
            <Loader2 className="w-4 h-4 animate-spin" /> :

            <Send className="w-4 h-4" />
            }
              {submitting ? tt("Envoi…") : tt("Envoyer")}
            </button>
          </div>
        </div>
      }
    </div>);

}
function FieldRenderer({
  field,
  value,
  onChange




}: {field: any;value: any;onChange: (v: any) => void;}) {
  const label = field.label || field.name;
  const description = field.description || field.hint;
  const required = !!field.required;
  const type = field.type;
  return (
    <div>
      <label className="label-base flex items-center gap-1.5">
        {label}
        {required &&
        <span className="w-1.5 h-1.5 rounded-full bg-danger inline-block" />
        }
      </label>
      {description &&
      <p className="text-xs text-ink-500 mb-2 -mt-1">{description}</p>
      }
      {renderControl(type, field, value, onChange)}
    </div>);

}
function renderControl(
type: string,
field: any,
value: any,
onChange: (v: any) => void)
{
  if (type === 'text')
  return (
    <AutoTextarea
      value={value || ''}
      onChange={onChange}
      placeholder={field.placeholder} />);


  if (type === 'scale')
  return (
    <ScaleControl
      min={field.min ?? 1}
      max={field.max ?? 10}
      value={value}
      onChange={onChange} />);


  if (type === 'mood')
  return (
    <MoodControl
      options={field.options || defaultMoodOptions()}
      value={value}
      onChange={onChange} />);


  if (type === 'choice' || type === 'radio')
  return (
    <RadioControl
      options={field.options || []}
      value={value}
      onChange={onChange} />);


  if (type === 'checkbox')
  return (
    <CheckboxControl
      options={field.options || []}
      value={value || []}
      onChange={onChange} />);


  if (type === 'select')
  return (
    <SelectControl
      options={field.options || []}
      value={value || ''}
      onChange={onChange}
      placeholder={field.placeholder} />);


  return (
    <AutoTextarea
      value={value || ''}
      onChange={onChange}
      placeholder={field.placeholder} />);


}
function AutoTextarea({
  value,
  onChange,
  placeholder




}: {value: string;onChange: (v: string) => void;placeholder?: string;}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = Math.max(40, ref.current.scrollHeight) + 'px';
    }
  }, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="input-base h-auto min-h-[80px] py-2.5 resize-none" />);


}
function ScaleControl({
  min,
  max,
  value,
  onChange





}: {min: number;max: number;value: any;onChange: (v: number) => void;}) {
  const items = [];
  for (let i = min; i <= max; i++) items.push(i);
  return (
    <div className="flex gap-1.5 flex-wrap">
      {items.map((n) => {
        const sel = value === n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={
            sel ?
            'min-w-[40px] h-10 px-2 rounded text-sm font-bold text-ink-900 shadow-raise border border-accent-600 tabular-nums transition-all' :
            'min-w-[40px] h-10 px-2 rounded text-sm text-ink-700 bg-white border border-ink-200 hover:border-ink-300 tabular-nums transition-all'
            }
            style={
            sel ?
            {
              background:
              'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)'
            } :
            undefined
            }>
            
            {n}
          </button>);

      })}
    </div>);

}
const moodMeta = [
{
  bg: '#D1FAE5',
  border: '#34D399',
  text: '#065F46'
},
{
  bg: '#ECFCCB',
  border: '#A3E635',
  text: '#3F6212'
},
{
  bg: '#FEF3C7',
  border: '#FBBF24',
  text: '#92400E'
},
{
  bg: '#FED7AA',
  border: '#FB923C',
  text: '#9A3412'
},
{
  bg: '#FECACA',
  border: '#F87171',
  text: '#991B1B'
}];

function defaultMoodOptions() {
  return [
  {
    value: 'tres_bien',
    label: tt("Très bien")
  },
  {
    value: 'bien',
    label: tt("Bien")
  },
  {
    value: 'neutre',
    label: tt("Neutre")
  },
  {
    value: 'difficile',
    label: tt("Difficile")
  },
  {
    value: 'tres_difficile',
    label: tt("Très difficile")
  }];

}
function MoodControl({
  options,
  value,
  onChange




}: {options: any[];value: any;onChange: (v: any) => void;}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      {options.map((opt, idx) => {
        const v = opt.value ?? opt;
        const lbl = opt.label ?? opt;
        const sel = value === v;
        const meta = moodMeta[idx] || moodMeta[2];
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className="h-12 px-2 rounded text-sm font-semibold transition-all"
            style={{
              background: sel ? meta.bg : '#fff',
              border: sel ? `1.5px solid ${meta.border}` : '1px solid #D9D6C6',
              color: sel ? meta.text : '#494638',
              boxShadow: sel ?
              `0 2px 6px -1px ${meta.border}40` :
              '0 1px 0 0 rgb(15 14 10 / 0.06)'
            }}>
            
            {lbl}
          </button>);

      })}
    </div>);

}
function RadioControl({
  options,
  value,
  onChange




}: {options: any[];value: any;onChange: (v: any) => void;}) {
  return (
    <div className="bg-white border border-ink-200 rounded shadow-flat overflow-hidden">
      {options.map((opt, i) => {
        const v = opt.value ?? opt;
        const lbl = opt.label ?? opt;
        const sel = value === v;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onChange(v)}
            className={`flex items-center gap-3 h-11 px-3 w-full text-start transition-colors ${sel ? 'bg-accent-50' : 'hover:bg-ink-50'} ${i < options.length - 1 ? 'border-b border-ink-150' : ''}`}>
            
            <span
              className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center ${sel ? 'border-2 border-accent-600' : 'border border-ink-300 bg-white'}`}>
              
              {sel && <span className="w-2 h-2 rounded-full bg-accent-500" />}
            </span>
            <span
              className={`text-sm ${sel ? 'font-semibold text-ink-900' : 'text-ink-700'}`}>
              
              {lbl}
            </span>
          </button>);

      })}
    </div>);

}
function CheckboxControl({
  options,
  value,
  onChange




}: {options: any[];value: any[];onChange: (v: any[]) => void;}) {
  const toggle = (v: any) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));else
    onChange([...value, v]);
  };
  return (
    <div className="bg-white border border-ink-200 rounded shadow-flat overflow-hidden">
      {options.map((opt, i) => {
        const v = opt.value ?? opt;
        const lbl = opt.label ?? opt;
        const sel = value.includes(v);
        return (
          <button
            key={i}
            type="button"
            onClick={() => toggle(v)}
            className={`flex items-center gap-3 h-11 px-3 w-full text-start transition-colors ${sel ? 'bg-accent-50' : 'hover:bg-ink-50'} ${i < options.length - 1 ? 'border-b border-ink-150' : ''}`}>
            
            <span
              className="w-4 h-4 rounded-sm border flex-shrink-0 flex items-center justify-center transition-all"
              style={{
                background: sel ?
                'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' :
                '#fff',
                borderColor: sel ? '#B88800' : '#BFBBA8'
              }}>
              
              {sel &&
              <Check className="w-3 h-3 text-ink-900" strokeWidth={3} />
              }
            </span>
            <span
              className={`text-sm ${sel ? 'font-semibold text-ink-900' : 'text-ink-700'}`}>
              
              {lbl}
            </span>
          </button>);

      })}
    </div>);

}
function SelectControl({
  options,
  value,
  onChange,
  placeholder





}: {options: any[];value: any;onChange: (v: any) => void;placeholder?: string;}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="input-base appearance-none pe-10"
      style={{
        backgroundImage:
        "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'><path d='M3 4.5l3 3 3-3' stroke='%236A6657' stroke-width='1.5' fill='none' stroke-linecap='round'/></svg>\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 12px center'
      }}>
      
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt, i) => {
        const v = opt.value ?? opt;
        const lbl = opt.label ?? opt;
        return (
          <option key={i} value={v}>
            {lbl}
          </option>);

      })}
    </select>);

}
function extractToken(lien?: string): string | null {
  if (!lien) return null;
  const m = lien.match(/\/anonymous\/([^/?#]+)/);
  return m ? m[1] : null;
}