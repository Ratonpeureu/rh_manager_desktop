import React from 'react';
import { useAuth } from '../lib/auth';
import { LogOut, CreditCard, Users, FileText,Mail } from 'lucide-react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { tt } from '@/i18n/translate';

export function Layout() {
  const { username, logout } = useAuth();
  const location = useLocation();

  const navigation = [
    {
      name: 'Paiements en attente',
      href: '/',
      icon: CreditCard
    },
    {
      name: 'Abonnements',
      href: '/abonnements',
      icon: Users
    },
    {
      name: 'Blog',
      href: '/blog',
      icon: FileText
    },
    {
      name: 'Emploi',
      href: '/emploi',
      icon: FileText
    },
    {
      name: 'Mailing',
      href: '/mailings',
      icon: Mail
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-e border-gray-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">{tt("Administration")}</h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors duration-150 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}>
                <item.icon
                  aria-hidden="true"
                  className={`me-3 flex-shrink-0 h-5 w-5 ${
                    isActive ? 'text-blue-700' : 'text-gray-400'
                  }`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center mb-4">
            <div className="text-sm font-medium text-gray-900 truncate">
              {username}
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center px-2 py-2 text-sm font-medium text-red-600 rounded-md transition-colors duration-150 hover:bg-red-50">
            <LogOut className="me-3 h-5 w-5" aria-hidden="true" />{tt("Déconnexion")}</button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}