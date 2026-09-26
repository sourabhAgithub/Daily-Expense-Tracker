import { ThemeToggle } from "../components/ThemeToggle";
import { Security } from "../pages/Security";
import { RecoveryCodeNotice } from "../components/RecoveryCodeNotice";
import { PasswordReset } from "../pages/PasswordReset";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  Outlet,
} from "react-router-dom";
import { AuthProvider, useAuth } from "../hooks/useAuth";
import { Loading } from "../components/ui";
import { Layout } from "../components/Layout";
import { Auth } from "../pages/Auth";
import { DashboardPage } from "../pages/Dashboard";
import { Expenses } from "../pages/Expenses";
import { Budgets } from "../pages/Budgets";
import { Categories } from "../pages/Categories";
function Protected() {
  const { user, loading } = useAuth();
  return loading ? (
    <Loading />
  ) : user ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace />
  );
}
export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeToggle />
        <RecoveryCodeNotice />
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route
            path="/forgot-password"
            element={<PasswordReset key="forgot" />}
          />
          <Route
            path="/reset-password"
            element={<Navigate to="/forgot-password" replace />}
          />
          <Route path="/register" element={<Auth register />} />
          <Route element={<Protected />}>
            <Route element={<Layout />}>
              <Route index element={<DashboardPage />} />
              <Route path="expenses" element={<Expenses />} />
              <Route path="budgets" element={<Budgets />} />
              <Route path="categories" element={<Categories />} />
              <Route path="security" element={<Security />} />
              <Route path="analytics" element={<DashboardPage analytics />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
