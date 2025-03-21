'use client'; // Client Component due to hooks

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { LayoutGrid, PiggyBank, Menu, X } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

function SideNav({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const menulist = [
    {
      id: 1,
      name: 'Dashboard',
      icon: LayoutGrid,
      path: '/dashboard',
    },
    {
      id: 2,
      name: 'Budgets',
      icon: PiggyBank,
      path: '/dashboard/budgets',
    },
  ];

  const pathname = usePathname();

  // Handle resize events to manage mobile state
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) { // md breakpoint
        setIsCollapsed(true);
      } else {
        setIsCollapsed(false);
        setIsMobileMenuOpen(false);
      }
    };

    handleResize(); // Initial check
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Mobile Menu Button */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-b p-4 flex justify-between items-center">
        <Image src={'/logo.svg'} alt="logo" width={32} height={32} className="rounded-full" />
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={`fixed md:static top-16 md:top-0 left-0 h-[calc(100vh-4rem)] md:h-screen bg-white dark:bg-gray-900 border-r shadow-sm flex flex-col justify-between p-4 transition-all duration-300 z-40
          ${isMobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0'}
          ${isCollapsed && !isMobileMenuOpen ? 'md:w-16' : 'md:w-64'}`}
      >
        {/* Logo and Toggle Section */}
        <div>
          <div className="flex items-center justify-between mb-8 md:mt-0 mt-4">
            {!isCollapsed && (
              <Image src={'/logo.svg'} alt="logo" width={40} height={40} className="rounded-full" />
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden md:block text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {isCollapsed ? <Menu size={24} /> : <X size={24} />}
            </button>
          </div>

          {/* Menu List */}
          <div className="space-y-2">
            {menulist.map((menu) => {
              const isActive = pathname === menu.path;
              return (
                <Link 
                  href={menu.path} 
                  key={menu.id}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <div
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors duration-200 ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-indigo-600 dark:hover:text-indigo-400'
                    }`}
                  >
                    <menu.icon size={20} />
                    {(!isCollapsed || isMobileMenuOpen) && (
                      <span className="text-sm font-medium">{menu.name}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Profile Section */}
        <div className="p-4 border-t dark:border-gray-700">
          <div className="flex items-center gap-3">
            <UserButton />
            {(!isCollapsed || isMobileMenuOpen) && (
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Profile</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 mt-16 md:mt-0 md:p-6 p-4 transition-all duration-300 md:ml-0"
           style={{ marginLeft: isCollapsed ? '4rem' : '16rem' }}
      >
        {children}
      </div>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}

export default SideNav;