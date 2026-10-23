import { useState, useEffect } from 'react';
import { useApi } from './api';

export function useFetch<T>(path: string, initialData: T) {
  const api = useApi();
  const [data, setData] = useState<T>(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api(path).
    then((res) => {
      if (alive) {
        setData(res);
        setError(null);
      }
    }).
    catch((err) => {
      if (alive) setError(err);
    }).
    finally(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [api, path]);

  return { data, loading, error };
}