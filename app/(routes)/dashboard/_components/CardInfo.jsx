import React, { useEffect } from 'react';

function Cardinfo({ budgetList }) {
  const [totalBudget, setTotalBudget] = React.useState(0);
  const [totalSpend, setTotalSpend] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);

  useEffect(() => {
    if (budgetList) {
      calculateInfo();
    }
  }, [budgetList]);

  const calculateInfo = () => {
    setIsLoading(true);
    let budgetSum = 0;
    let spendSum = 0;
    
    budgetList.forEach(budget => {
      budgetSum += Number(budget.amount) || 0;
      spendSum += Number(budget.totalSpend) || 0;
    });
    
    setTotalBudget(budgetSum);
    setTotalSpend(spendSum);
    setIsLoading(false);
  };

  return (
    <div className='mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
      {isLoading ? (
        <p role="status">Loading budget totals…</p>
      ) : (
        <>
          <div className='p-7 border rounded-lg flex items-center justify-between'>
            <div>
              <h2 className='text-sm'>Total Budget</h2>
              <h2 className='font-bold text-2xl'>₹{totalBudget.toLocaleString('en-IN')}</h2>
            </div>
          </div>

          <div className='p-7 border rounded-lg flex items-center justify-between'>
            <div>
              <h2 className='text-sm'>Total Spend</h2>
              <h2 className='font-bold text-2xl'>₹{totalSpend.toLocaleString('en-IN')}</h2>
            </div>
          </div>

          <div className='p-7 border rounded-lg flex items-center justify-between'>
            <div>
              <h2 className='text-sm'>No. of Budgets</h2>
              <h2 className='font-bold text-2xl'>{budgetList?.length || 0}</h2>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Cardinfo;