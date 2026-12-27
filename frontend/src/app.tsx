import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { useAuth } from "@/features/auth/auth-context";
import { LoginPage } from "@/features/auth/login-page";
import { SignupPage } from "@/features/auth/signup-page";
import { HomePage } from "@/features/home/home-page";
import { NotFoundPage } from "@/features/home/not-found-page";
import { PrivacyPage } from "@/features/home/privacy-page";

// Visitors who aren't logged in don't download these.
const AppLayout = lazy(() => import("@/layout/app-layout"));
const DocumentsPage = lazy(() => import("@/features/library/documents-page"));
const DocumentPage = lazy(() => import("@/features/library/document-page"));
const AskAllPage = lazy(() => import("@/features/chat/ask-all-page"));
const DecksPage = lazy(() => import("@/features/cards/decks-page"));
const DeckPage = lazy(() => import("@/features/cards/deck-page"));
const AccountPage = lazy(() => import("@/features/account/account-page"));

function LoggedInOnly() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // The key gives each user a fresh start, so nothing stays on screen from the last one.
  return <AppLayout key={user.id} />;
}

function LoggedOutOnly() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  return user ? <Navigate to={location.state?.from ?? "/documents"} replace /> : <Outlet />;
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route element={<LoggedOutOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>
        <Route element={<LoggedInOnly />}>
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/documents/:id" element={<DocumentPage />} />
          <Route path="/ask" element={<AskAllPage />} />
          <Route path="/flashcards" element={<DecksPage />} />
          <Route path="/flashcards/:id" element={<DeckPage />} />
          <Route path="/account" element={<AccountPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
