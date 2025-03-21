"use client";
import React, { useState } from 'react';
import NextLink from 'next/link';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import EmojiPicker from 'emoji-picker-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { db } from '@/utils/db.config';
import { Budgets, Expenses } from '@/utils/schema';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import { eq } from 'drizzle-orm';

function BudgetItem({ budget, isLoading = false, refreshData }) {
  const Skeleton = () => (
    <div className="p-5 border rounded-lg animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gray-200 rounded-full" />
          <div className="space-y-2">
            <div className="w-32 h-4 bg-gray-200 rounded" />
            <div className="w-20 h-3 bg-gray-200 rounded" />
          </div>
        </div>
        <div className="w-20 h-6 bg-gray-200 rounded" />
      </div>
      <div className="mt-5">
        <div className="flex justify-between items-center gap-4 mb-3">
          <div className="w-20 h-3 bg-gray-200 rounded" />
          <div className="w-20 h-3 bg-gray-200 rounded" />
        </div>
        <div className="w-full h-2 bg-gray-200 rounded-full" />
      </div>
    </div>
  );

  const progressWidth = budget?.totalSpend && budget?.amount 
    ? Math.min((budget.totalSpend / budget.amount) * 100, 100) 
    : 0;

  const [emojiIcon, setEmojiIcon] = useState(budget?.icon || '💰');
  const [openEmojiPicker, setOpenEmojiPicker] = useState(false);
  const [name, setName] = useState(budget?.name || '');
  const [amount, setAmount] = useState(budget?.amount || '');

  const onEditBudget = async () => {
    try {
      const result = await db.update(Budgets)
        .set({
          name: name,
          amount: String(amount),
          icon: emojiIcon
        })
        .where(eq(Budgets.id, budget.id))
        .returning({ updatedId: Budgets.id });

      if (result && result.length > 0) {
        toast.success(
          <div className="w-full">
            <span className="font-bold">Budget "{name}" updated</span>
            <br />
            <span className="font-bold">Updated on: {new Date().toLocaleString()}</span>
          </div>,
          {
            style: {
              textAlign: 'left',
              padding: '10px',
            },
          }
        );
        if (refreshData) {
          await refreshData();
        }
      }
    } catch (error) {
      console.error('Error updating budget:', error);
      toast.error(
        <span className="font-bold">Failed to update budget: {error.message}</span>,
        {
          style: {
            textAlign: 'left',
            padding: '10px',
          },
        }
      );
    }
  };

  const onDeleteBudget = async () => {
    try {
      // Delete associated expenses first
      const expensesResult = await db.delete(Expenses)
        .where(eq(Expenses.budgetId, budget.id))
        .execute(); // Use execute() for delete operations without returning

      console.log('Expenses deleted:', expensesResult);

      // Then delete the budget
      const budgetResult = await db.delete(Budgets)
        .where(eq(Budgets.id, budget.id))
        .returning({ deletedId: Budgets.id });

      console.log('Budget deleted:', budgetResult);

      if (budgetResult && budgetResult.length > 0) {
        toast.success(
          <div className="w-full">
            <span className="font-bold">Budget "{budget.name}" deleted</span>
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
        if (refreshData) {
          await refreshData();
        }
      } else {
        throw new Error('No budget was deleted');
      }
    } catch (error) {
      console.error('Detailed error deleting budget:', error);
      toast.error(
        <span className="font-bold">Failed to delete budget: {error.message}</span>,
        {
          style: {
            textAlign: 'left',
            padding: '10px',
          },
        }
      );
    }
  };

  if (isLoading || !budget) {
    return <Skeleton />;
  }

  return (
    <div className="relative">
      <NextLink href={`/dashboard/expenses/${budget?.id}`} className="block">
        <div className="p-5 border rounded-lg hover:shadow-md transition-shadow duration-300">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="text-3xl p-3 bg-slate-100 rounded-full animate-fade-in">
                {budget?.icon || '💰'}
              </div>
              <div className="animate-fade-in">
                <h2 className="text-lg font-semibold text-gray-800">
                  {budget.name || 'Unnamed Budget'}
                </h2>
                <p className="text-sm text-gray-500">
                  {budget.totalItem || 0} Item{budget.totalItem !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div className="text-right animate-fade-in">
              <h2 className="text-xl font-bold text-gray-900">
                ₹{budget.amount || 0}
              </h2>
            </div>
          </div>
          <div className="mt-5 animate-fade-in">
            <div className="flex justify-between items-center gap-4 mb-3">
              <h2 className="text-xs text-slate-400">
                ₹{budget.totalSpend || 0} Spend
              </h2>
              <h2 className="text-xs text-slate-400">
                ₹{(budget.amount || 0) - (budget.totalSpend || 0)} Remaining
              </h2>
            </div>
            <div className="w-full bg-slate-300 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-1000 ease-in-out"
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>
        </div>
      </NextLink>
      
      <div className="absolute top-2 right-2 flex gap-2">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm">
              <Pencil size={16} />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Budget</DialogTitle>
              <DialogDescription>
                <div className="mt-5">
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setOpenEmojiPicker(!openEmojiPicker)}
                  >
                    {emojiIcon}
                  </Button>
                  <div className="absolute z-20">
                    {openEmojiPicker && (
                      <EmojiPicker
                        onEmojiClick={(emojiObject) => {
                          setEmojiIcon(emojiObject.emoji);
                          setOpenEmojiPicker(false);
                        }}
                      />
                    )}
                  </div>
                  <div className="mt-1">
                    <h2 className="text-black font-medium my-1">Budget Name</h2>
                    <Input
                      value={name}
                      placeholder="e.g. Home Decoration"
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="mt-1">
                    <h2 className="text-black font-medium my-1">Budget Amount</h2>
                    <Input
                      type="number"
                      value={amount}
                      placeholder="e.g. ₹5000"
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-start">
              <DialogClose asChild>
                <Button
                  className="mt-5 w-full"
                  disabled={!(name && amount)}
                  onClick={onEditBudget}
                >
                  Update Budget
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700">
              <Trash2 size={16} />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Budget</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete the budget "{budget.name}"? 
                This will also delete all associated expenses and cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-start">
              <DialogClose asChild>
                <Button variant="outline" className="mr-2">
                  Cancel
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button
                  variant="destructive"
                  onClick={onDeleteBudget}
                >
                  Delete
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

const styles = `
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-fade-in {
    animation: fadeIn 0.5s ease-out forwards;
  }
`;

export default BudgetItem;