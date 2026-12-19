"use client";
import React, { useEffect, useState } from 'react';
import CreateBudget from './CreateBudget';
import BudgetItem from './BudgetItem';
import * as api from '@/app/actions';
import { useUser } from '@clerk/nextjs';

function BudgetList() {
  const [budgetList, setBudgetList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useUser();

  useEffect(() => {
    if (user) getBudgetlist();
    const reload=()=>getBudgetlist(true); window.addEventListener('ledger-refresh',reload);return ()=>window.removeEventListener('ledger-refresh',reload)
  }, [user]);

  const getBudgetlist = async (quiet) => {
    if(!quiet)setIsLoading(true);
    try {
      const result = await api.budgets();
      setBudgetList(result);
    } catch (error) {
      console.error('Error fetching budget list:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-7">
      <div className="tiles">
        <CreateBudget refreshData={getBudgetlist} />
        {isLoading ? (
          Array(3).fill(0).map((_, index) => (
            <BudgetItem key={index} isLoading={true} />
          ))
        ) : budgetList.length > 0 ? (
          budgetList.map((budget) => (
            <BudgetItem
              budget={budget}
              key={budget.id}
              refreshData={getBudgetlist}
            />
          ))
        ) : (
          <div className="col-span-full text-center py-10 bg-white rounded-lg shadow-md">
            <p className="text-gray-500">No budgets found. Create one to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default BudgetList;