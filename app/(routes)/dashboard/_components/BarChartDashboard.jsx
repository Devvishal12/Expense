import React, { useEffect, useState } from 'react';
import { Cell, Bar, BarChart, Legend, Tooltip, XAxis, YAxis, ResponsiveContainer, CartesianGrid } from 'recharts';
import { m } from 'motion/react';

function BarChartDashboard({ budgetList }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(!budgetList || budgetList.length === 0);
  }, [budgetList]);

  // Enhanced Custom Tooltip with null checks
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length >= 2) {
      const budget = payload[0].value || 0; // Default to 0 if undefined
      const spent = payload[1].value || 0;  // Default to 0 if undefined
      const remaining = budget - spent;
      return (
        <div className="bento mono">
          <p className="font-semibold mb-2">{label}</p>
          <p className="muted">Budget: ₹{budget.toLocaleString('en-IN')}</p>
          <p className="muted">Spent: ₹{spent.toLocaleString('en-IN')}</p>
          <p className={remaining >= 0 ? "okText" : "overText"}>
            Remaining: ₹{remaining.toLocaleString('en-IN')}
          </p>
        </div>
      );
    }
    return null;
  };

  const SkeletonChart = () => (
    <div className="bento ">
      <div className="animate-pulse space-y-4">
        <div className="h-6 w-48 bg-gray-200 rounded"></div>
        <div className="h-96 w-full bg-gray-100 rounded-lg"></div>
      </div>
    </div>
  );

  // Normalize budgetList data to ensure amount and totalSpend are numbers
  const normalizedBudgetList = budgetList?.map(item => ({
    ...item,
    amount: Number(item.amount) || 0,
    totalSpend: Number(item.totalSpend) || 0,
    name: item.name || 'Unnamed Budget',
  })) || [];

  return (
    <m.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}

      className="bento "
    >
      {isLoading ? (
        <SkeletonChart />
      ) : (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Budget Overview</h2>
            <span className="text-sm text-gray-600">{normalizedBudgetList.length} Categories</span>
          </div>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={normalizedBudgetList} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={70} tick={{ fill: 'var(--dim)' }} />
              <YAxis tickFormatter={(value) => `₹${value.toLocaleString('en-IN')}`} tick={{ fill: 'var(--dim)' }} />
              <Tooltip cursor={false} isAnimationActive={false} content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={36} />
              <Bar isAnimationActive={false} dataKey="amount" fill="#52525B" radius={[3, 3, 0, 0]} name="Total Budget">
                {normalizedBudgetList.map((item,i)=><Cell key={item.id+':'+item.amount+':'+item.totalSpend} className="growUp" style={{'--i':i}}/>)}
              </Bar>
              <Bar isAnimationActive={false} dataKey="totalSpend" fill="var(--positive)" radius={[3, 3, 0, 0]} name="Amount Spent">
                {normalizedBudgetList.map((item,i)=><Cell key={item.id+':'+item.amount+':'+item.totalSpend} className="growUp" style={{'--i':i}}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </m.div>
  );
}

export default BarChartDashboard;