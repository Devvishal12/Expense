"use client";
import React, { useState, useId } from 'react';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import * as api from '@/app/actions';
import { toast } from 'sonner';

function CreateBudget({ refreshData }) {
  const nameId = useId();
  const amountId = useId();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');

  const onCreateBudget = async () => {
    try {
      const result = await api.saveBudget({name, amount, icon:''});

      if (result) {
        refreshData();
        toast.success('Budget created');
      }
    } catch (error) {
      toast.error('Failed to create budget');
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="fusionCTA self-start justify-self-start px-5 py-3">Create budget</button>
      </DialogTrigger>
      <DialogContent className="bg-card rounded-lg ">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">Create budget</DialogTitle>
          <DialogDescription>Set the amount you plan to spend in this budget.</DialogDescription>
            <div className="financeForm">
              <div>
                <label htmlFor={nameId}>Budget name</label>
                <Input
                  id={nameId}
                  placeholder="e.g. Groceries"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border-gray-300 rounded-md focus:ring-ring focus:border-ring"
                />
              </div>
              <div>
                <label htmlFor={amountId}>Spending limit (₹)</label>
                <Input
                  id={amountId}
                  type="number"
                  placeholder="e.g. ₹5000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full border-gray-300 rounded-md focus:ring-ring focus:border-ring"
                />
              </div>
            </div>
        </DialogHeader>
        <DialogFooter className="mt-6">
          <DialogClose asChild>
            <Button
              className="pill primaryPill raisedAction w-full"
              disabled={!name || !amount}
              onClick={onCreateBudget}
            >
              Create Budget
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default CreateBudget;