import { StoreProvider } from '@/tools_rh/lib/store';
import { Outlet } from 'react-router-dom';

export default function OutilsProvider() {
  return (
    <StoreProvider>
      <Outlet />
    </StoreProvider>
  );
}