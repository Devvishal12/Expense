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

function CreateBudget({refreshData}) {
  const [emojiIcon, setEmojiIcon] = useState('😊'); // Initial emoji
  const [openEmojiPicker, setOpenEmojiPicker] = useState(false);

  const [name, setName] = useState();
  const [amount, setAmount] = useState();

  const {user}=useUser();
  /**
   * USED TO CREATE NEW BUDGETS
   */
  
  
  const onCreateBudget = async () => {
    const result = await db.insert(Budgets)
      .values({
        name: name,
        amount: amount,
        createdBy: user?.primaryEmailAddress?.emailAddress,
        icon: emojiIcon // Matches lowercase 'icon'
      }).returning({ insertedId: Budgets.id });
  
    if (result) {

      refreshData()
      toast('New Budget Created!');
    }
  };

  return (
    <div>
      <Dialog>
        <DialogTrigger asChild>
          <div className="bg-slate-100 p-10 rounded-md items-center flex flex-col border-2 border-dashed border-slate-200 cursor-pointer hover:shadow-md">
            <h2 className="text-3xl">+</h2>
            <h2>Create New Budgets</h2>
          </div>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Budget</DialogTitle>
            <DialogDescription>
                <div className='mt-5' >
              <Button 
                size="lg"
                variant="outline" 
                onClick={() => setOpenEmojiPicker(!openEmojiPicker)}
              >
                {emojiIcon}
              </Button>
              
              <div className='absolute z-20' >
                {openEmojiPicker && (
                  <EmojiPicker 
                    onEmojiClick={(emojiObject) => {
                      setEmojiIcon(emojiObject.emoji); // Set the selected emoji

                      setOpenEmojiPicker(false); // Close picker after selection
                    }} 
                  />
                )}
              </div>
              <div className='mt-1' >
                <h2 className='text-black font-medium my-1' >Budget Name</h2>
                <Input placeholder="e.g. Home Decoration" 
                onChange={(e)=>setName(e.target.value)} />
              </div>
              <div className='mt-1' >
                <h2 className='text-black font-medium my-1' >Budget Amount</h2>
                <Input
                type="number"
                placeholder="e.g. ₹5000"
                onChange={(e)=>setAmount(e.target.value)} />
              </div>

              
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-start">
          <DialogClose asChild>
          <Button className="mt-5 w-full" 
                  disabled={!(name&&amount)}
                  onClick={()=>onCreateBudget()}
              >Create Budget</Button>
          </DialogClose>
        </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CreateBudget;