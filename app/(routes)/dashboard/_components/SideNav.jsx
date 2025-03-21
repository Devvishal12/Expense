'use client'; // Client Component due to hooks

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { LayoutGrid, Notebook, PiggyBank, Menu, X, ReceiptText, ReceiptTextIcon } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

function SideNav({ children }) { // Accept children prop
  const [isCollapsed, setIsCollapsed] = useState(false);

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

  useEffect(() => {
    console.log(pathname);
  }, [pathname]);

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div
        className={`h-screen ${
          isCollapsed ? 'w-16' : 'w-64'
        } bg-white dark:bg-gray-900 border-r shadow-sm fixed top-0 left-0 flex flex-col justify-between p-4 transition-all duration-300`}
      >
        {/* Logo and Toggle Section */}
        <div>
          <div className="flex items-center justify-between mb-8">
            {!isCollapsed && (
              <Image src={'/logo.svg'} alt="logo" width={40} height={40} className="rounded-full" />
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {isCollapsed ? <Menu size={24} /> : <X size={24} />}
            </button>
          </div>

          {/* Menu List */}
          <div className="space-y-2">
            {menulist.map((menu) => {
              const isActive = pathname === menu.path;
              return (
                <Link href={menu.path} key={menu.id}>
                  <div
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors duration-200 ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-indigo-600 dark:hover:text-indigo-400'
                    }`}
                  >
                    <menu.icon size={20} />
                    {!isCollapsed && (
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
            {!isCollapsed && (
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Profile</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`flex-1 ${isCollapsed ? 'ml-16' : 'ml-64'} p-6 transition-all duration-300`}>
        {children}
      </div>
    </div>
  );
}

export default SideNav;