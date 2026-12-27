import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./app";
import { AuthProvider } from "./features/auth/auth-context";
import { Toaster } from "./components/ui/sonner";
import { ErrorBoundary } from "./layout/error-boundary";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
