'use client'
import {SignOutButton} from '@clerk/nextjs'
import {Dialog,DialogContent,DialogTitle,DialogDescription,DialogTrigger,DialogClose} from './ui/dialog'

export default function ConfirmExit({children}) {
  return <Dialog>
    <DialogTrigger asChild>{children}</DialogTrigger>
    <DialogContent className="sm:max-w-sm">
      <DialogTitle>Sign out of this browser?</DialogTitle>
      <DialogDescription>To sign back in, approve this browser on your phone.</DialogDescription>
      <div className="flex justify-end gap-3">
        <DialogClose className="press">Cancel</DialogClose>
        <SignOutButton redirectUrl="/?signedOut=1"><button className="press exitAction">Sign out</button></SignOutButton>
      </div>
    </DialogContent>
  </Dialog>
}
