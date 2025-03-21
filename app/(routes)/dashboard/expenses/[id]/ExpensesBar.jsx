"use client";
import { db } from '@/utils/db.config';
import { Budgets, Expenses } from '@/utils/schema';
import { useUser } from '@clerk/nextjs';
import { eq, getTableColumns, sql } from 'drizzle-orm';
import React, { useEffect, useState } from 'react';
import BudgetItem from '../../budgets/_components/BudgetItem';
import ExpensesBar from './ExpensesBar'; // Import the ExpensesBar component
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function ExpensesScreen({ params: paramsPromise }) {
  const { user } = useUser();
  const params = React.use(paramsPromise);
  const [budgetInfo, setBudgetInfo] = useState(null);
  const [expensesList, setExpensesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newExpense, setNewExpense] = useState({ name: '', amount: '' });

  useEffect(() => {
    if (user && params?.id) {
      getBudgetInfo();
      getExpensesList();
    }
  }, [user, params?.id]);

  const getBudgetInfo = async () => {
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
      .where(eq(Budgets.id, params.id))
      .groupBy(Budgets.id);

      setBudgetInfo(result[0]);
    } catch (error) {
      console.error('Error fetching budget info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getExpensesList = async () => {
    try {
      const expenses = await db.select()
        .from(Expenses)
        .where(eq(Expenses.budgetId, params.id));
      setExpensesList(expenses);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const addExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.name || !newExpense.amount) return;

    try {
      const currentTime = new Date().toISOString();
      await db.insert(Expenses).values({
        name: newExpense.name,
        amount: parseFloat(newExpense.amount),
        budgetId: params.id,
        createdAt: currentTime,
      });
      setNewExpense({ name: '', amount: '' });
      await Promise.all([getBudgetInfo(), getExpensesList()]);
      
      toast.success(
        <div className="w-full">
          <span className="font-bold">Expense "{newExpense.name}" Added</span>
          <br />
          <span className="font-bold">Added on: {new Date(currentTime).toLocaleString()}</span>
        </div>,
        {
          style: {
            textAlign: 'left',
            padding: '10px',
          },
        }
      );
    } catch (error) {
      console.error('Error adding expense:', error);
      toast.error(
        <span className="font-bold">Failed to add expense</span>,
        {
          style: {
            textAlign: 'left',
            padding: '10px',
          },
        }
      );
    }
  };

  const deleteExpense = async (expenseId, expenseName) => {
    try {
      await db.delete(Expenses)
        .where(eq(Expenses.id, expenseId));
      await Promise.all([getBudgetInfo(), getExpensesList()]);
      
      toast.success(
        <div className="w-full">
          <span className="font-bold">Expense "{expenseName}" deleted</span>
          <br />
          <span className="font-bold">Deleted on: {new Date().toLocaleString()}</span>
        </div>,
        {
          style: {
            textAlign: 'left',
            padding: '10px',
          },
        }
      );
    } catch (error) {
      console.error('Error deleting expense:', error);
      toast.error(
        <span className="font-bold">Failed to delete expense</span>,
        {
          style: {
            textAlign: 'left',
            padding: '10px',
          },
        }
      );
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewExpense(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="p-10">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/dashboard/budgets">
          <button className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded hover:bg-gray-200">
            <ArrowLeft size={20} />
            Back to Budgets
          </button>
        </Link>
        <h2 className="text-2xl font-bold">My Expenses</h2>
      </div>
      
      <div className="mb-8">
        <BudgetItem budget={budgetInfo} isLoading={isLoading} />
      </div>
      
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4">Add New Expense</h3>
        <form onSubmit={addExpense} className="flex gap-4">
          <input
            type="text"
            name="name"
            value={newExpense.name}
            onChange={handleInputChange}
            placeholder="Expense Name"
            className="border rounded p-2"
          />
          <input
            type="number"
            name="amount"
            value={newExpense.amount}
            onChange={handleInputChange}
            placeholder="Amount"
            className="border rounded p-2"
            step="0.01"
          />
          <button
            type="submit"
            className="bg-primary text-white px-4 py-2 rounded hover:bg-opacity-90"
          >
            Add Expense
          </button>
        </form>
      </div>
      
      <div className="mb-8">
        <ExpensesBar expensesList={expensesList} />
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4">Expense List</h3>
        {expensesList.length > 0 ? (
          <div className="space-y-4">
            {expensesList.map((expense) => (
              <div
                key={expense.id}
                className="flex justify-between items-center p-4 border rounded-lg"
              >
                <div>
                  <p className="font-medium">{expense.name}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(expense.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-bold">₹{expense.amount}</p>
                  <button
                    onClick={() => deleteExpense(expense.id, expense.name)}
                    className="text-red-500 hover:text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No expenses found for this budget.</p>
        )}
      </div>
    </div>
  );
}

export default ExpensesScreen;