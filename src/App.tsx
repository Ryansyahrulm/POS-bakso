import { ToastContainer } from '@/components/ui/ToastContainer';
import { PosProvider, usePos } from '@/context/PosContext';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { AppShell } from '@/layout/AppShell';

function PosRoot() {
  const { state } = usePos();
  return (
    <>
      {state.session ? <AppShell /> : <LoginScreen />}
      <ToastContainer />
    </>
  );
}

export function App() {
  return (
    <PosProvider>
      <PosRoot />
    </PosProvider>
  );
}

export default App;
