'use server'

import { auth } from '@clerk/nextjs/server'
import { database } from '@/lib/database'
import { ledger } from '@/lib/ledger.mjs'

async function account() {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in required')
  return ledger(database(), userId)
}

export async function budgets(...args) {
  return (await account()).budgets(...args)
}

export async function expenses(...args) {
  return (await account()).expenses(...args)
}

export async function saveBudget(...args) {
  return (await account()).saveBudget(...args)
}

export async function removeBudget(...args) {
  return (await account()).removeBudget(...args)
}

export async function addExpense(...args) {
  return (await account()).addExpense(...args)
}

export async function removeExpense(...args) {
  return (await account()).removeExpense(...args)
}

export async function destinations() {
  return (await account()).destinations()
}

export async function shareExpense(expense, group) {
  return (await account()).shareExpense(expense, group)
}

export async function groupTotals() {
  return (await account()).groupTotals()
}

export async function setCity(group,city){
  return (await account()).setCity(group,city)
}
export async function globe(group){
  return (await account()).globe(group)
}
