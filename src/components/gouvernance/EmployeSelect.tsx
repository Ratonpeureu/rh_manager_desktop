import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Select } from '@/components/ui/Field'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { tt } from '@/i18n/translate';

/* Sélecteur d'employé — la liste vient de getEmployes(false), aucun
   filtrage ni tri côté front. Sert uniquement à fournir l'employe_id
   exigé par les routes /api/gouvernance/employes/{employe_id}/... */

type Emp = {
  id: string
  nom?: string
  prenom?: string
  poste?: string
}

export function EmployeSelect({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (id: string) => void
  className?: string
}) {
  const [list, setList] = useState<Emp[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await getEmployes(false)
        setList(Array.isArray(data) ? data : [])
      } catch (e: any) {
        toast.error(e?.message || tt("Erreur de chargement des employés"))
      }
    })()
  }, [])

  return (
    <Select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    >
      <option value="">{tt("— Sélectionner un employé —")}</option>
      {list.map((emp) => (
        <option key={emp.id} value={emp.id}>
          {emp.prenom} {emp.nom}
          {emp.poste ? ` · ${emp.poste}` : ''}
        </option>
      ))}
    </Select>
  )
}