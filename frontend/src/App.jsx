import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import Layout from './components/layout/Layout';
import Spinner from './components/ui/Spinner';
import { useAuth } from './context/AuthContext';

// Chargement différé des pages (code-splitting).
const Home = lazy(() => import('./pages/Home.jsx'));
const Shop = lazy(() => import('./pages/Shop.jsx'));
const ProductDetail = lazy(() => import('./pages/ProductDetail.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const SurfExperience = lazy(() => import('./pages/SurfExperience.jsx'));
const SurfEnvironment = lazy(() => import('./pages/SurfEnvironment.jsx'));
const SurfCoach = lazy(() => import('./pages/SurfCoach.jsx'));
const Recommendations = lazy(() => import('./pages/Recommendations.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

/** Route protégée : redirige vers /connexion si non authentifié. */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Vérification de la session…" />;
  if (!isAuthenticated) return <Navigate to="/connexion" state={{ from: location.pathname }} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Suspense fallback={<Spinner />}><Home /></Suspense>} />
        <Route path="/boutique" element={<Suspense fallback={<Spinner />}><Shop /></Suspense>} />
        <Route path="/produit/:id" element={<Suspense fallback={<Spinner />}><ProductDetail /></Suspense>} />
        <Route path="/panier" element={<Suspense fallback={<Spinner />}><Cart /></Suspense>} />
        <Route path="/connexion" element={<Suspense fallback={<Spinner />}><Login /></Suspense>} />
        <Route path="/inscription" element={<Suspense fallback={<Spinner />}><Register /></Suspense>} />
        <Route path="/recommandations" element={<Suspense fallback={<Spinner />}><Recommendations /></Suspense>} />
        <Route path="/surf/environnement" element={<Suspense fallback={<Spinner />}><SurfEnvironment /></Suspense>} />
        <Route path="/surf/coach" element={<Suspense fallback={<Spinner />}><SurfCoach /></Suspense>} />
        <Route
          path="/surf"
          element={<ProtectedRoute><Suspense fallback={<Spinner />}><SurfExperience /></Suspense></ProtectedRoute>}
        />
        <Route
          path="/dashboard"
          element={<ProtectedRoute><Suspense fallback={<Spinner />}><Dashboard /></Suspense></ProtectedRoute>}
        />
        <Route path="*" element={<Suspense fallback={<Spinner />}><NotFound /></Suspense>} />
      </Route>
    </Routes>
  );
}
