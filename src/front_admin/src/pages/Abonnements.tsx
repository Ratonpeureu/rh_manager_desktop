import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { Loader2 } from 'lucide-react';
export function Abonnements() {
  const [abonnements, setAbonnements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fetchAbonnements = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/admin/abonnements');
      setAbonnements(data);
      setError('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchAbonnements();
  }, []);
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
      </div>);

  }
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-md">
        {error}
      </div>);

  }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Abonnements</h2>
        <button
          onClick={fetchAbonnements}
          className="text-sm text-blue-600 hover:text-blue-800">
          
          Rafraîchir
        </button>
      </div>

      {abonnements.length === 0 ?
      <div className="bg-white border border-gray-200 rounded-lg p-8 text-center text-gray-500">
          Aucun abonnement trouvé.
        </div> :

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  
                    Entreprise ID
                  </th>
                  <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  
                    Statut
                  </th>
                  <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  
                    Formule
                  </th>
                  <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  
                    Employés
                  </th>
                  <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  
                    Échéance
                  </th>
                  <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  
                    Montant (FCFA)
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {abonnements.map((abo, idx) =>
              <tr
                key={abo.entreprise_id || idx}
                className="hover:bg-gray-50">
                
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {abo.entreprise_id || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${abo.statut === 'actif' ? 'bg-green-100 text-green-800' : abo.statut === 'trial' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                    
                        {abo.statut || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {abo.formule || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {abo.nb_employes_autorises ?? '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {abo.echeance ?
                  new Date(abo.echeance).toLocaleDateString() :
                  '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {abo.dernier_montant_fcfa ?? '-'}
                    </td>
                  </tr>
              )}
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>);

}