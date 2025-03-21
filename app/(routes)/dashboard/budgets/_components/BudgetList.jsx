"use client";
import React, { useEffect, useState } from 'react';
import CreateBudget from './CreateBudget';
import BudgetItem from './BudgetItem';
import { db } from '@/utils/db.config';
import { desc, eq, getTableColumns, sql } from 'drizzle-orm';
import { Budgets, Expenses } from '@/utils/schema';
import { useUser } from '@clerk/nextjs';

function BudgetList() {
  const [budgetList, setBudgetList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useUser();

  useEffect(() => {
    if (user) {
      getBudgetlist();
    }
  }, [user]);

  const getBudgetlist = async () => {
    setIsLoading(true);
    try {
      const result = await db.select({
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

  return (
    <div className='mt-7'>
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
        <CreateBudget 
          refreshData={getBudgetlist} // Already has this prop
        />
        {isLoading ? (
          Array(3).fill(0).map((_, index) => (
            <BudgetItem key={index} isLoading={true} />
          ))
        ) : budgetList.length > 0 ? (
          budgetList.map((budget) => (
            <BudgetItem 
              budget={budget} 
              key={budget.id} 
              refreshData={getBudgetlist} // Add refreshData prop here
            />
          ))
        ) : (
          <div className="col-span-full text-center py-10">
            <p className="text-gray-500">No budgets found. Create one to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default BudgetList;