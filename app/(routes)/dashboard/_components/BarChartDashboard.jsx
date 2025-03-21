import React, { useEffect, useState } from 'react';
import { 
  Bar, 
  BarChart, 
  Legend, 
  Tooltip, 
  XAxis, 
  YAxis, 
  ResponsiveContainer,
  CartesianGrid 
} from 'recharts';
import { motion } from 'framer-motion'; // Added for animations

function BarChartDashboard({ budgetList }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(!budgetList || budgetList.length === 0);
  }, [budgetList]);

  // Enhanced Custom Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const remaining = payload[0].value - payload[1].value;
      return (
        <div className="bg-gray-800 text-white p-4 rounded-xl shadow-xl border border-gray-700">
          <p className="font-semibold text-lg mb-2">{label}</p>
          <div className="space-y-1">
            <p className="text-blue-400">
              Budget: <span className="font-medium">₹{payload[0].value.toLocaleString('en-IN')}</span>
            </p>
            <p className="text-purple-400">
              Spent: <span className="font-medium">₹{payload[1].value.toLocaleString('en-IN')}</span>
            </p>
            <p className={remaining >= 0 ? "text-green-400" : "text-red-400"}>
              Remaining: <span className="font-medium">₹{remaining.toLocaleString('en-IN')}</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // Improved Skeleton Chart
  const SkeletonChart = () => (
    <div className="border rounded-xl p-6 bg-white shadow-md">
      <div className="animate-pulse space-y-4">
        <div className="h-6 w-48 bg-gray-200 rounded"></div>
        <div className="h-[350px] w-full bg-gray-100 rounded-lg">
          <div className="flex h-full p-4">
            <div className="w-10 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-4 w-full bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="flex-1 flex justify-around items-end p-4">
              {[...Array(4)].map((_, i) => (
                <div 
                  key={i}
                  className="w-14 bg-gray-200 rounded-t-lg"
                  style={{ height: `${Math.random() * 80 + 20}%` }}
                ></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {isLoading ? (
        <SkeletonChart />
      ) : (
        <div className="border rounded-xl p-6 bg-white shadow-md hover:shadow-xl transition-all duration-300">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-800">
              Budget Overview
            </h2>
            <span className="text-sm text-gray-500">
              {budgetList.length} Categories
            </span>
          </div>
          
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={budgetList}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid 
                strokeDasharray="4 4" 
                stroke="#e5e7eb" 
                vertical={false}
                opacity={0.5}
              />
              <XAxis 
                dataKey="name" 
                stroke="#6b7280"
                fontSize={14}
                tickLine={false}
                axisLine={{ stroke: '#e5e7eb' }}
                angle={-45}
                textAnchor="end"
                height={70}
                interval={0}
                tick={{ fill: '#6b7280' }}
              />
              <YAxis
                stroke="#6b7280"
                fontSize={14}
                tickLine={false}
                axisLine={{ stroke: '#e5e7eb' }}
                tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`}
                tick={{ fill: '#6b7280' }}
              />
              <Tooltip 
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(139, 92, 246, 0.1)' }}
                animationDuration={200}
              />
              <Legend 
                verticalAlign="top" 
                height={40}
                iconSize={12}
                wrapperStyle={{ paddingBottom: 20 }}
                formatter={(value) => (
                  <span className="text-gray-700 text-sm font-medium ml-2">
                    {value === 'amount' ? 'Total Budget' : 'Amount Spent'}
                  </span>
                )}
              />
              <Bar 
                dataKey="amount" 
                stackId="a" 
                fill="#a78bfa" // Softer purple
                radius={[6, 6, 0, 0]}
                name="Total Budget"
                barSize={50}
                opacity={0.85}
                animationDuration={800}
              />
              <Bar 
                dataKey="totalSpend" 
                stackId="a" 
                fill="#7c3aed" // Vibrant purple
                radius={[6, 6, 0, 0]}
                name="Amount Spent"
                barSize={50}
                animationDuration={800}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}

export default BarChartDashboard;