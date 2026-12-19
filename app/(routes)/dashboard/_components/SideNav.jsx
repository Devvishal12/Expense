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
    {id: 3, name: 'Approvals', icon: LayoutGrid, path: '/dashboard/team'},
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
    <div className="flex min-h-screen flex-col md:flex-row bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {/* Mobile Menu Button */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Image 
            src={'/logo.svg'} 
            alt="Application logo" 
            width={36} 
            height={36} 
            className="rounded-full" 
            priority
          />
          <span className="text-xl font-bold text-gray-900 dark:text-white">Budget</span>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Sidebar */}
      <nav
        className={`fixed md:static top-16 md:top-0 left-0 h-[calc(100vh-4rem)] md:h-screen bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col justify-between p-6 transition-all duration-300 ease-in-out z-40 overflow-hidden
          ${isMobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full md:translate-x-0'}
          ${isCollapsed && !isMobileMenuOpen ? 'md:w-24' : 'md:w-72'}`}
        aria-label="Main navigation"
      >
        {/* Logo and Toggle Section */}
        <div>
          <div className="flex flex-col items-center md:flex-row md:justify-between mb-10 md:mt-0 mt-6">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <Image 
                src={'/logo.svg'} 
                alt="Application logo" 
                width={40} 
                height={40} 
                className="rounded-full transition-all duration-300" 
                priority
              />
              {(!isCollapsed || isMobileMenuOpen) && (
                <span className="text-xl font-bold text-gray-900 dark:text-white">Budget</span>
              )}
            </div>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden md:block text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mt-4 md:mt-0"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <Menu size={28} /> : <X size={28} />}
            </button>
          </div>

          {/* Menu List */}
          <ul className="space-y-3">
            {menulist.map((menu) => {
              const isActive = pathname === menu.path;
              return (
                <li key={menu.id} className="relative group">
                  <Link 
                    href={menu.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-center md:justify-start gap-4 p-3 rounded-xl cursor-pointer transition-all duration-200 transform hover:scale-105 bg-opacity-80 ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-lg'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-gray-800 hover:text-indigo-600 dark:hover:text-indigo-400'
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <menu.icon size={28} aria-hidden="true" className="mx-auto md:mx-0" />
                    {(!isCollapsed || isMobileMenuOpen) && (
                      <span className="text-base font-semibold">{menu.name}</span>
                    )}
                  </Link>
                  {isCollapsed && !isMobileMenuOpen && (
                    <span className="absolute left-full ml-2 px-2 py-1 text-sm bg-gray-800 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                      {menu.name}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Profile Section */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 mt-6">
          <div className="flex items-center justify-center md:justify-start gap-4">
            <UserButton />
            {(!isCollapsed || isMobileMenuOpen) && (
              <span className="text-base font-semibold text-gray-700 dark:text-gray-300">Profile</span>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main 
        className="flex-1 mt-16 md:mt-0 md:p-8 p-6 transition-all duration-300 bg-gray-50 dark:bg-gray-950"
      >
        <div className="w-full h-full" style={{ transform: `translateX(${isCollapsed ? '6rem' : '18rem'})`, transition: 'transform 0.3s ease-in-out' }}>
          {children}
        </div>
      </main>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-30 md:hidden transition-opacity duration-300"
          onClick={() => setIsMobileMenuOpen(false)}
          onKeyDown={(e) => e.key === 'Escape' && setIsMobileMenuOpen(false)}
          role="button"
          tabIndex={0}
          aria-label="Close mobile menu"
        />
      )}
    </div>
  );
}

export default SideNav;