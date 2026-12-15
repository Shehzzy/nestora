import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { api } from '../lib/api';

const FavoritesContext = createContext(null);

/** Saved listing ids for the signed-in user, so every heart button stays in sync. */
export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [ids, setIds] = useState(new Set());

  useEffect(() => {
    if (!user) return setIds(new Set());
    api.get('/favorites').then((r) => setIds(new Set(r.ids.map(String)))).catch(() => {});
  }, [user]);

  const toggle = useCallback(
    async (id) => {
      if (!user) {
        navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
        return;
      }
      const had = ids.has(id);
      setIds((s) => {
        const n = new Set(s);
        had ? n.delete(id) : n.add(id);
        return n;
      });
      try {
        const { saved } = await api.post(`/favorites/${id}`);
        toast.success(saved ? 'Saved to your list' : 'Removed from saved');
      } catch (err) {
        setIds((s) => {
          const n = new Set(s);
          had ? n.add(id) : n.delete(id);
          return n;
        });
        toast.error(err.message);
      }
    },
    [user, ids, navigate, location, toast],
  );

  return <FavoritesContext.Provider value={{ ids, toggle, isSaved: (id) => ids.has(String(id)) }}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
