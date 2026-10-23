import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
export function Paiements() {
  const { username } = useAuth();
  const [paiements, setPaiements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState<{
    [key: string]: string;
  }>({});
  const fetchPaiements = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/admin/paiements-en-attente');
      setPaiements(data);
      setError('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchPaiements();
  }, []);
  const handleConfirmer = async (id: string) => {
    try {
      setActionLoading(`confirm-${id}`);
      await apiFetch(`/admin/paiements/${id}/confirmer`, {
        method: 'POST',
        body: JSON.stringify({
          admin_email: username
        })
      });
      await fetchPaiements();
    } catch (err: any) {
      alert(`Erreur: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };
  const handleRejeter = async (id: string) => {
    const note = rejectNote[id] || '';
    if (!note.trim()) {
      alert('Veuillez saisir un motif de rejet');
      return;
    }
    try {
      setActionLoading(`reject-${id}`);
      await apiFetch(`/admin/paiements/${id}/rejeter`, {
        method: 'POST',
        body: JSON.stringify({
          admin_email: username,
          note
        })
      });
      await fetchPaiements();
    } catch (err: any) {
      alert(`Erreur: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };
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
        <h2 className="text-2xl font-bold text-gray-900">
          Paiements en attente
        </h2>
        <button
          onClick={fetchPaiements}
          className="text-sm text-blue-600 hover:text-blue-800">
          
          Rafraîchir
        </button>
      </div>

      {paiements.length === 0 ?
      <div className="bg-white border border-gray-200 rounded-lg p-8 text-center text-gray-500">
          Aucun paiement en attente.
        </div> :

      <div className="grid gap-6">
          {paiements.map((p, index) => {
          const id = p.id;
          return (
            <div
              key={id || index}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
              
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {Object.entries(p).map(([key, value]) =>
                  <div key={key} className="flex flex-col">
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="mt-1 text-sm text-gray-900">
                          {value === null ? '-' : String(value)}
                        </span>
                      </div>
                  )}
                  </div>

                  {id ?
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-4 border-t border-gray-100">
                      <button
                    onClick={() => handleConfirmer(id)}
                    disabled={actionLoading !== null}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50">
                    
                        {actionLoading === `confirm-${id}` ?
                    <Loader2 className="animate-spin mr-2 h-4 w-4" /> :

                    <CheckCircle className="mr-2 h-4 w-4" />
                    }
                        Confirmer
                      </button>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                      type="text"
                      placeholder="Motif de rejet..."
                      value={rejectNote[id] || ''}
                      onChange={(e) =>
                      setRejectNote({
                        ...rejectNote,
                        [id]: e.target.value
                      })
                      }
                      className="block w-full sm:w-64 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                    
                        <button
                      onClick={() => handleRejeter(id)}
                      disabled={actionLoading !== null}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50">
                      
                          {actionLoading === `reject-${id}` ?
                      <Loader2 className="animate-spin mr-2 h-4 w-4" /> :

                      <XCircle className="mr-2 h-4 w-4" />
                      }
                          Rejeter
                        </button>
                      </div>
                    </div> :

                <div className="pt-4 border-t border-gray-100 text-sm text-amber-600">
                      Action impossible : l'identifiant du paiement n'est pas
                      disponible.
                    </div>
                }
                </div>
              </div>);

        })}
        </div>
      }
    </div>);

}