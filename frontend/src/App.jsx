import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Spaces from "./pages/Spaces";
import Settlements from "./pages/Settlements";

function hasAuthToken() {
  try {
    return Boolean(localStorage.getItem("sg_token"));
  } catch {
    return false;
  }
}

function ProtectedRoute({ children }) {
  if (!hasAuthToken()) {
    return <Navigate to="/auth?mode=login" replace />;
  }
  return children;
}

function FallbackRoute() {
  return <Navigate to={hasAuthToken() ? "/dashboard" : "/"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <History />
            </ProtectedRoute>
          }
        />
        <Route
          path="/spaces"
          element={
            <ProtectedRoute>
              <Spaces />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settlements"
          element={
            <ProtectedRoute>
              <Settlements />
            </ProtectedRoute>
          }
        />

        {/* Redirect unknown paths to dashboard when authenticated, otherwise landing */}
        <Route path="*" element={<FallbackRoute />} />
      </Routes>
    </BrowserRouter>
  );
}