"use client";
import React, { useState } from 'react';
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
import { Budgets } from '@/utils/schema';
import { useUser } from '@clerk/nextjs';
import { toast } from 'sonner';

function CreateBudget({ refreshData }) {
  const [emojiIcon, setEmojiIcon] = useState('😊');
  const [openEmojiPicker, setOpenEmojiPicker] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const { user } = useUser();

  const onCreateBudget = async () => {
    try {
      const result = await db.insert(Budgets)
        .values({
          name,
          amount,
          createdBy: user?.primaryEmailAddress?.emailAddress,
          icon: emojiIcon,
        })
        .returning({ insertedId: Budgets.id });

      if (result) {
        refreshData();
        toast.success('New Budget Created!');
      }
    } catch (error) {
      toast.error('Failed to create budget');
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className="bg-gray-50 p-10 rounded-lg flex flex-col items-center border-2 border-dashed border-gray-200 cursor-pointer hover:shadow-md transition-shadow">
          <h2 className="text-3xl text-gray-700">+</h2>
          <h2 className="text-lg font-semibold text-gray-900">Create New Budget</h2>
        </div>
      </DialogTrigger>
      <DialogContent className="bg-white rounded-lg shadow-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">Create New Budget</DialogTitle>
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
                  placeholder="e.g. Home Decoration"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <h2 className="text-sm font-medium text-gray-700 mb-1">Budget Amount</h2>
                <Input
                  type="number"
                  placeholder="e.g. ₹5000"
                  value={amount}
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