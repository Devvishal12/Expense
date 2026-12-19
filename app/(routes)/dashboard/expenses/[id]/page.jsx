"use client";
import ShareExpense, { useGroups, GroupPicker } from '@/components/ShareExpense'
import * as api from '@/app/actions';
import { useUser } from '@clerk/nextjs';
import React, { useEffect, useState } from 'react';
import BudgetItem from '../../budgets/_components/BudgetItem';
import { toast } from 'sonner';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function ExpensesScreen({ params: route }) {
  const params = React.use(route);
  const { user } = useUser();
  const groups = useGroups(user?.id);
  const [budgetInfo, setBudgetInfo] = useState(null);
  const [expensesList, setExpensesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newExpense, setNewExpense] = useState({ name: '', amount: '' });

  useEffect(() => {
    if (user && params?.id) {
      getBudgetInfo();
      getExpensesList();
    }
    const reload=()=>{getBudgetInfo(true);getExpensesList()};window.addEventListener('ledger-refresh',reload);return ()=>window.removeEventListener('ledger-refresh',reload)
  }, [user, params]);

  const getBudgetInfo = async (quiet) => {
    if(!quiet)setIsLoading(true);
    try {
      const result = await api.budgets(params.id);
      setBudgetInfo(result[0]);
    } catch (error) {
      console.error('Error fetching budget info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getExpensesList = async () => {
    try {
      const expenses = await api.expenses(params.id);
      setExpensesList(expenses);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const [group,setGroup] = useState('')
  const [saving,setSaving] = useState(false)
  const addExpense = async (e) => {
    e.preventDefault();
    if (saving || !newExpense.name || !newExpense.amount) return;
    setSaving(true)

    try {

      await api.addExpense(params.id,newExpense,group || null)
      setGroup('')
      setNewExpense({ name: '', amount: '' });
      await Promise.all([getBudgetInfo(), getExpensesList()]);
      toast.success(group ? 'Expense added and shared' : 'Private expense added');
    } catch (error) {
      toast.error('Could not add expense. Check the amount and group.');
    } finally {
      setSaving(false)
    }
  };

  const deleteExpense = async (expenseId, expenseName) => {
    if (expensesList.find(item=>item.id===expenseId)?.shared?.length &&
        !window.confirm('Delete this expense and remove it from all shared groups?')) return
    try {
      await api.removeExpense(expenseId);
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

  if (!isLoading && !budgetInfo) return <Link href="/dashboard/budgets">Budget unavailable. Return to budgets</Link>
  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <Link href="/dashboard/budgets">
          <Button variant="outline" className="pill flex items-center gap-2 border-gray-300 text-gray-700 hover:bg-gray-100">
            <ArrowLeft size={20} />
            Back to Budgets
          </Button>
        </Link>
        <h2 className="text-2xl font-bold text-gray-900">My Expenses</h2>
      </div>

      <div className="mb-8">
        <BudgetItem key={budgetInfo?.id} budget={budgetInfo} isLoading={isLoading} refreshData={getBudgetInfo} />
      </div>

      <div className="mb-8 bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Expense</h3>
        <form onSubmit={addExpense} className="grid gap-4 lg:grid-cols-2">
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
            step="0.01" min="0.01"
          />
          <GroupPicker groups={groups} value={group} onChange={setGroup} privateOption/>
          <Button disabled={saving}
            type="submit"
            className="pill primaryPill raisedAction bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {saving ? 'Saving…' : group ? 'Add & share' : 'Add Expense'}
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
                className="flex flex-wrap gap-2 justify-between items-center p-4 border border-gray-200 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{expense.name}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(expense.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-bold text-gray-900">₹{expense.amount}</p>
                  <ShareExpense expense={expense} groups={groups} refresh={getExpensesList}/>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Delete expense" className="pill iconOnly danger"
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