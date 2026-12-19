"use client"
import { Button } from '@/components/ui/button'
import { UserButton, useUser } from '@clerk/nextjs'
import Image from 'next/image'
import Link from 'next/link' // Import Next.js Link
import React from 'react'

function Header() {
  const { user, isSignedIn } = useUser();
  return (
    <div className='p-5 flex justify-between items-center border-b shadow-md'>
      <Image 
        src={'/logo.svg'} 
        alt='logo'
        width={50}
        height={50}
      />
      {isSignedIn ? (
        <UserButton />
      ) : (
        <Link href={'/dashboard/groups'}>
          <Button>Get Started</Button>
        </Link>
      )}
    </div>
  )
}

export default Header