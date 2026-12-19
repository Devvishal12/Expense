'use server'

import {auth} from '@clerk/nextjs/server'
import {database} from '@/lib/database'
import {invoices,openInvoice} from '@/lib/invoices.mjs'

async function account(){
  const {userId}=await auth()
  return invoices(database(),userId)
}

export async function createInvoice(ids){
  return (await account()).create(ids)
}
export async function listInvoices(){
  return (await account()).list()
}
export async function revokeInvoice(token){
  return (await account()).revoke(token)
}
export async function readInvoice(token){
  return openInvoice(database(),token)
}
