"use client";
import { db } from '@/utils/db.config';
import { Budgets, Expenses } from '@/utils/schema';
import { useUser } from '@clerk/nextjs';
import { eq, getTableColumns, sql } from 'drizzle-orm';
import React, { useEffect, useState } from 'react';
import BudgetItem from '../../budgets/_components/BudgetItem';
import { toast } from 'sonner';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function ExpensesScreen({ params }) {
  const { user } = useUser();
  const [budgetInfo, setBudgetInfo] = useState(null);
  const [expensesList, setExpensesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newExpense, setNewExpense] = useState({ name: '', amount: '' });

  useEffect(() => {
    if (user && params?.id) {
      getBudgetInfo();
      getExpensesList();
    }
  }, [user, params]);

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
      toast.success('Expense added successfully');
    } catch (error) {
      toast.error('Failed to add expense');
    }
  };

  const deleteExpense = async (expenseId, expenseName) => {
    try {
      await db.delete(Expenses).where(eq(Expenses.id, expenseId));
      await Promise.all([getBudgetInfo(), getExpensesList()]);
      toast.success('Expense deleted successfully');
    } catch (error) {
      toast.error('Failed to delete expense');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewExpense(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/dashboard/budgets">
          <Button variant="outline" className="flex items-center gap-2 border-gray-300 text-gray-700 hover:bg-gray-100">
            <ArrowLeft size={20} />
            Back to Budgets
          </Button>
        </Link>
        <h2 className="text-2xl font-bold text-gray-900">My Expenses</h2>
      </div>

      <div className="mb-8">
        <BudgetItem budget={budgetInfo} isLoading={isLoading} />
      </div>

      <div className="mb-8 bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Expense</h3>
        <form onSubmit={addExpense} className="flex gap-4">
          <Input
            type="text"
            name="name"
            value={newExpense.name}
            onChange={handleInputChange}
            placeholder="Expense Name"
            className="border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
          />
          <Input
            type="number"
            name="amount"
            value={newExpense.amount}
            onChange={handleInputChange}
            placeholder="Amount"
            className="border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            step="0.01"
          />
          <Button
            type="submit"
            className="bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Add Expense
          </Button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Expense List</h3>
        {expensesList.length > 0 ? (
          <div className="space-y-4">
            {expensesList.map((expense) => (
              <div
                key={expense.id}
                className="flex justify-between items-center p-4 border border-gray-200 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{expense.name}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(expense.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-bold text-gray-900">₹{expense.amount}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => deleteExpense(expense.id, expense.name)}
                  >
                    <Trash2 size={16} />
                  </Button>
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