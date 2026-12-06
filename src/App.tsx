import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/auth/LoginPage';
import { RequireAuth } from '@/auth/RequireAuth';
import { RequireRole } from '@/auth/RequireRole';
import { AppShell } from '@/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { PiecesListPage } from '@/pages/pieces/PiecesListPage';
import { PieceFormPage } from '@/pages/pieces/PieceFormPage';
import { MakersListPage } from '@/pages/makers/MakersListPage';
import { MakerFormPage } from '@/pages/makers/MakerFormPage';
import { OrdersListPage } from '@/pages/orders/OrdersListPage';
import { OrderDetailPage } from '@/pages/orders/OrderDetailPage';
import { UsersListPage } from '@/pages/users/UsersListPage';
import { UserDetailPage } from '@/pages/users/UserDetailPage';
import { AdminsListPage } from '@/pages/admins/AdminsListPage';
import { AdminFormPage } from '@/pages/admins/AdminFormPage';
import { SellersListPage } from '@/pages/sellers/SellersListPage';
import { SellerDetailPage } from '@/pages/sellers/SellerDetailPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { useAuth } from '@/auth/AuthProvider';

function RootRedirect() {
  const { token } = useAuth();
  return <Navigate to={token ? '/dashboard' : '/login'} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RootRedirect />} />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/pieces" element={<PiecesListPage />} />
        <Route path="/pieces/new" element={<PieceFormPage />} />
        <Route path="/pieces/:id" element={<PieceFormPage />} />

        <Route
          path="/makers"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <MakersListPage />
            </RequireRole>
          }
        />
        <Route
          path="/makers/new"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <MakerFormPage />
            </RequireRole>
          }
        />
        <Route
          path="/makers/:id"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <MakerFormPage />
            </RequireRole>
          }
        />

        <Route
          path="/sellers"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <SellersListPage />
            </RequireRole>
          }
        />
        <Route
          path="/sellers/:id"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <SellerDetailPage />
            </RequireRole>
          }
        />

        <Route path="/orders" element={<OrdersListPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />

        <Route path="/users" element={<UsersListPage />} />
        <Route path="/users/:id" element={<UserDetailPage />} />

        <Route
          path="/admin-users"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <AdminsListPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin-users/new"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <AdminsListPage defaultCreateOpen />
            </RequireRole>
          }
        />
        <Route
          path="/admin-users/:id"
          element={
            <RequireRole roles={['SUPERADMIN']}>
              <AdminFormPage />
            </RequireRole>
          }
        />

        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
