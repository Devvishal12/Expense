import React from 'react';
import BudgetList from './_components/BudgetList';

function Budgets() {
  return (
    <div className='p-4 md:p-6'>
      <h2 className='font-medium text-xl' >Your budgets</h2>
      <BudgetList />
    </div>
  );
}

export default Budgets;