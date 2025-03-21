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
    <div className="p-5 border border-gray-200 rounded-lg bg-white animate-pulse">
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
        .set({ name, amount: String(amount), icon: emojiIcon })
        .where(eq(Budgets.id, budget.id))
        .returning({ updatedId: Budgets.id });

      if (result?.length > 0) {
        toast.success('Budget updated successfully');
        refreshData?.();
      }
    } catch (error) {
      toast.error('Failed to update budget');
    }
  };

  const onDeleteBudget = async () => {
    try {
      await db.delete(Expenses).where(eq(Expenses.budgetId, budget.id)).execute();
      const result = await db.delete(Budgets)
        .where(eq(Budgets.id, budget.id))
        .returning({ deletedId: Budgets.id });

      if (result?.length > 0) {
        toast.success('Budget deleted successfully');
        refreshData?.();
      }
    } catch (error) {
      toast.error('Failed to delete budget');
    }
  };

  if (isLoading || !budget) return <Skeleton />;

  return (
    <div className="relative">
      <NextLink href={`/dashboard/expenses/${budget?.id}`} className="block">
        <div className="p-5 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="text-3xl p-3 bg-gray-100 rounded-full">{budget?.icon || '💰'}</div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{budget.name || 'Unnamed Budget'}</h2>
                <p className="text-sm text-gray-500">{budget.totalItem || 0} Item{budget.totalItem !== 1 ? 's' : ''}</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-bold text-gray-900">₹{budget.amount || 0}</h2>
            </div>
          </div>
          <div className="mt-5">
            <div className="flex justify-between items-center gap-4 mb-3">
              <h2 className="text-xs text-gray-500">₹{budget.totalSpend || 0} Spent</h2>
              <h2 className="text-xs text-gray-500">₹{(budget.amount || 0) - (budget.totalSpend || 0)} Remaining</h2>
            </div>
            <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-2 rounded-full transition-all duration-1000 ease-in-out"
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>
        </div>
      </NextLink>
      <div className="absolute top-2 right-2 flex gap-2">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-600 hover:text-indigo-600">
              <Pencil size={16} />
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-white rounded-lg shadow-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold text-gray-900">Edit Budget</DialogTitle>
              <DialogDescription className="text-gray-600">
                <div className="mt-5 space-y-4">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-gray-300 text-gray-700 hover:bg-gray-100"
                    onClick={() => setOpenEmojiPicker(!openEmojiPicker)}
                  >
                    {emojiIcon}
                  </Button>
                  {openEmojiPicker && (
                    <div className="absolute z-20">
                      <EmojiPicker
                        onEmojiClick={(emojiObject) => {
                          setEmojiIcon(emojiObject.emoji);
                          setOpenEmojiPicker(false);
                        }}
                      />
                    </div>
                  )}
                  <div>
                    <h2 className="text-sm font-medium text-gray-700 mb-1">Budget Name</h2>
                    <Input
                      value={name}
                      placeholder="e.g. Home Decoration"
                      onChange={(e) => setName(e.target.value)}
                      className="w-full border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-gray-700 mb-1">Budget Amount</h2>
                    <Input
                      type="number"
                      value={amount}
                      placeholder="e.g. ₹5000"
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-6">
              <DialogClose asChild>
                <Button
                  className="w-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-gray-400"
                  disabled={!name || !amount}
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
          <DialogContent className="bg-white rounded-lg shadow-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold text-gray-900">Delete Budget</DialogTitle>
              <DialogDescription className="text-gray-600">
                Are you sure you want to delete "{budget.name}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-6 flex gap-2">
              <DialogClose asChild>
                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-100">
                  Cancel
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button
                  variant="destructive"
                  className="bg-red-600 text-white hover:bg-red-700"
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

export default BudgetItem;