import { useEffect, useMemo, useState } from 'react'
import {
  FileText,
  Search,
  User,
  Users,
} from 'lucide-react'

import EmployeeDocumentsTabs from './DocumentEmps'
import { getEmployes } from '@/lib/api_routes/emp_api'

type EmployeeSummary = {
  id: string
  prenom?: string
  nom?: string
  poste?: string
  departement?: string
  actif?: boolean | number
}

export default function DocumentsAgentsPage() {
  const [employees, setEmployees] = useState<EmployeeSummary[]>([])
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadEmployees = async () => {
      setLoading(true)

      try {
        const response = await getEmployes(true)
        const list = Array.isArray(response) ? response : []

        setEmployees(list)

        if (list.length > 0) {
          setSelectedEmployeeId(list[0].id)
        }
      } catch {
        setEmployees([])
      } finally {
        setLoading(false)
      }
    }

    void loadEmployees()
  }, [])

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return employees

    return employees.filter((employee) => {
      const searchable = [
        employee.prenom,
        employee.nom,
        employee.poste,
        employee.departement,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchable.includes(query)
    })
  }, [employees, search])

  const selectedEmployee =
    employees.find((employee) => employee.id === selectedEmployeeId) || null

  if (loading) {
    return (
      <div className="panel flex min-h-[320px] items-center justify-center">
        <div className="text-sm font-semibold text-ink-500">
          Chargement des employés…
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="panel overflow-hidden">
        <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="label-micro mb-2 flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-accent-600" />
              Dossiers collaborateurs
            </div>

            <h1 className="font-display text-3xl text-ink-900">
              Documents des agents
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-ink-600">
              Consulte les photos, documents ajoutés à la fiche employé et
              documents RH générés pour chaque collaborateur.
            </p>
          </div>

          <div className="tag-accent">
            <Users className="h-3 w-3" />
            {employees.length} employé{employees.length > 1 ? 's' : ''}
          </div>
        </div>
      </header>

      {employees.length === 0 ? (
        <div className="panel px-6 py-16 text-center">
          <Users className="mx-auto h-8 w-8 text-ink-400" />
          <h2 className="mt-3 text-lg font-semibold text-ink-900">
            Aucun employé actif
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Créez un employé pour consulter son dossier documentaire.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="panel h-fit overflow-hidden">
            <div className="border-b border-ink-200 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher un agent…"
                  className="h-10 w-full rounded-md border border-ink-200 bg-white pl-9 pr-3 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-accent-500"
                />
              </div>
            </div>

            <div className="max-h-[650px] overflow-y-auto p-2">
              {filteredEmployees.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-ink-500">
                  Aucun agent trouvé.
                </div>
              ) : (
                filteredEmployees.map((employee) => {
                  const isSelected = employee.id === selectedEmployeeId
                  const initials =
                    `${(employee.prenom || ' ')[0]}${(employee.nom || ' ')[0]}`
                      .trim()
                      .toUpperCase() || '—'

                  return (
                    <button
                      key={employee.id}
                      type="button"
                      onClick={() => setSelectedEmployeeId(employee.id)}
                      className={[
                        'flex w-full items-center gap-3 rounded-md p-3 text-left transition-colors',
                        isSelected
                          ? 'bg-accent-50 ring-1 ring-accent-400'
                          : 'hover:bg-ink-50',
                      ].join(' ')}
                    >
                      <div
                        className={[
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                          isSelected
                            ? 'bg-accent-400 text-ink-900'
                            : 'bg-ink-100 text-ink-700',
                        ].join(' ')}
                      >
                        {initials}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">
                          {employee.prenom} {employee.nom}
                        </p>

                        <p className="truncate text-[11px] text-ink-500">
                          {employee.poste || employee.departement || 'Employé'}
                        </p>
                      </div>

                      {isSelected && (
                        <FileText className="h-4 w-4 shrink-0 text-accent-700" />
                      )}
                    </button>
                  )
                })
              )}
            </div>
          </aside>

          <main className="min-w-0">
            {selectedEmployee ? (
              <EmployeeDocumentsTabs
                key={selectedEmployee.id}
                employeeId={selectedEmployee.id}
                employeeName={`${selectedEmployee.prenom || ''} ${
                  selectedEmployee.nom || ''
                }`.trim()}
              />
            ) : (
              <div className="panel px-6 py-16 text-center">
                <User className="mx-auto h-8 w-8 text-ink-400" />
                <p className="mt-3 text-sm text-ink-500">
                  Sélectionne un employé pour consulter son dossier.
                </p>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  )
}