"use client";
import { useUser } from '@clerk/nextjs';
import React, { useEffect, useState } from 'react';
import Cardinfo from './_components/CardInfo';
import { db } from '@/utils/db.config';
import { Budgets, Expenses } from '@/utils/schema';
import { getTableColumns, sql, eq, desc } from 'drizzle-orm';
import BarChartDashboard from './_components/BarChartDashboard';
import BudgetItem from './budgets/_components/BudgetItem';
import { motion } from 'framer-motion';

function Dashboard() {
  const { user } = useUser();
  const [budgetList, setBudgetList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      getBudgetList();
    }
  }, [user]);

  const getBudgetList = async () => {
    setIsLoading(true);
    try {
      const result = await db
        .select({
          ...getTableColumns(Budgets),
          totalSpend: sql`sum(${Expenses.amount})`.mapWith(Number),
          totalItem: sql`count(${Expenses.id})`.mapWith(Number),
        })
        .from(Budgets)
        .leftJoin(Expenses, eq(Budgets.id, Expenses.budgetId))
        .where(eq(Budgets.createdBy, user?.primaryEmailAddress?.emailAddress))
        .groupBy(Budgets.id)
        .orderBy(desc(Budgets.id));

      setBudgetList(result);
    } catch (error) {
      console.error('Error fetching budget list:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Skeleton Components
  const SkeletonCard = () => (
    <div className="animate-pulse grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
      ))}
    </div>
  );

  const SkeletonBudgetItem = () => (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="h-24 bg-gray-200 rounded-xl"></div>
        </div>
      ))}
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="p-6 md:p-8 min-h-screen bg-gray-50"
    >
      {/* Header */}
      <div className="mb-6">
        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-8 w-48 bg-gray-200 rounded"></div>
            <div className="h-4 w-64 bg-gray-200 rounded mt-2"></div>
          </div>
        ) : (
          <div>
            <h2 className="font-bold text-3xl text-gray-800">
              Hi, {user?.fullName} ✌️
            </h2>
            <p className="text-gray-600 mt-1">
              Here's what's happening with your money. Let's manage your expenses!
            </p>
          </div>
        )}
      </div>

      {/* Cards */}
      {isLoading ? <SkeletonCard /> : <Cardinfo budgetList={budgetList} />}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2">
          <BarChartDashboard budgetList={budgetList} />
        </div>
        <div className="lg:col-span-1">
          {isLoading ? (
            <SkeletonBudgetItem />
          ) : (
            <div className="space-y-4">
              {budgetList.length > 0 ? (
                budgetList.map((budget, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <BudgetItem budget={budget} />
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-xl shadow-md">
                  <p className="text-gray-500">No budgets created yet</p>
                  <button 
                    onClick={getBudgetList}
                    className="mt-2 text-blue-600 hover:underline"
                  >
                    Refresh
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default Dashboard;