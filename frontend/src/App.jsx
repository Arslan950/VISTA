import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppShell } from './components/AppShell';
import { Login } from './pages/Login';
import { Sales } from './pages/Sales';
import { Mails } from './pages/Mails';
import { MailDetail } from './pages/MailDetail';
import { Tasks } from './pages/Tasks';
import { Upload } from './pages/Upload';
import { Inventory } from "./pages/Inventory.jsx"
import { Billing } from './pages/Billing.jsx';
import { Profile } from './pages/Profile.jsx';
import { Orchestrator } from './pages/Orchestrator';
export function App() {
    return (<AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace/>}/>
          <Route path="/login" element={<Login />}/>
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/sales" element={<Sales />}/>
              <Route path="/mails" element={<Mails />}/>
              <Route path="/mail/:id" element={<MailDetail />}/>
              <Route path="/tasks" element={<Tasks />}/>
              <Route path="/upload" element={<Upload />}/>
              <Route path="/inventory" element={<Inventory />}/>
              <Route path="/billing" element={<Billing />}/>
              <Route path="/home" element={<Orchestrator/>}/>
              <Route path="/profile" element={<Profile />}/>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/login" replace/>}/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>);
}
