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
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth register />} />
          <Route element={<Protected />}>
            <Route element={<Layout />}>
              <Route index element={<DashboardPage />} />
              <Route path="expenses" element={<Expenses />} />
              <Route path="budgets" element={<Budgets />} />
              <Route path="categories" element={<Categories />} />
              <Route path="analytics" element={<DashboardPage analytics />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
