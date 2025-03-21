"use client";
import React, { useEffect } from 'react'; // Added useEffect import
import { useRouter } from 'next/navigation'; // Added useRouter import
import SideNav from './_components/SideNav';
import DashboardHeader from './_components/DashboardHeader';
import { db } from '@/utils/db.config';
import { eq } from 'drizzle-orm';
import { useUser } from '@clerk/nextjs';
import { Budgets } from '@/utils/schema.jsx'; // Import the schema object

function DashboardLayout({ children }) {
  const { user } = useUser();
  const router = useRouter(); // Now properly defined

  useEffect(() => {
    if (user) {
      checkUserBudgets();
    }
  }, [user]);

  const checkUserBudgets = async () => {
    const result = await db
      .select()
      .from(Budgets) // Use the imported Budgets object
      .where(eq(Budgets.createdBy, user?.primaryEmailAddress?.emailAddress)); // Use Budgets.createdBy

    console.log(result);
    if (result?.length === 0) { // Fixed typo: == to ===
      router.replace('/dashboard/budgets');
    }
  };

  return (
    <div>
      <div className="fixed md:w-64 hidden md:block">
        <SideNav />
      </div>
      <div className="md:ml-64">
        <DashboardHeader />
        {children}
      </div>
    </div>
  );
}

export default DashboardLayout;