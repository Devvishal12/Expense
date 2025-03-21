import { PiggyBank, ReceiptText, Wallet } from 'lucide-react';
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

  // Skeleton Card Component
  const SkeletonCard = () => (
    <div className='p-7 border rounded-lg flex items-center justify-between animate-pulse'>
      <div>
        <div className='h-4 w-20 bg-gray-200 rounded mb-2'></div>
        <div className='h-8 w-32 bg-gray-200 rounded'></div>
      </div>
      <div className='bg-gray-200 p-3 h-12 w-12 rounded-full'></div>
    </div>
  );

  return (
    <div className='mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
      {isLoading ? (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : (
        <>
          <div className='p-7 border rounded-lg flex items-center justify-between'>
            <div>
              <h2 className='text-sm'>Total Budget</h2>
              <h2 className='font-bold text-2xl'>₹{totalBudget.toLocaleString('en-IN')}</h2>
            </div>
            <PiggyBank className='bg-primary p-3 h-12 w-12 rounded-full text-white' />
          </div>

          <div className='p-7 border rounded-lg flex items-center justify-between'>
            <div>
              <h2 className='text-sm'>Total Spend</h2>
              <h2 className='font-bold text-2xl'>₹{totalSpend.toLocaleString('en-IN')}</h2>
            </div>
            <ReceiptText className='bg-primary p-3 h-12 w-12 rounded-full text-white' />
          </div>

          <div className='p-7 border rounded-lg flex items-center justify-between'>
            <div>
              <h2 className='text-sm'>No. of Budgets</h2>
              <h2 className='font-bold text-2xl'>{budgetList?.length || 0}</h2>
            </div>
            <Wallet className='bg-primary p-3 h-12 w-12 rounded-full text-white' />
          </div>
        </>
      )}
    </div>
  );
}

export default Cardinfo;