import type {Transaction} from '../types';
export const formatMoney=(amount:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount);
export const formatMonth=(month:string)=>new Date(month+'-01T00:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
export const monthTransactions=(transactions:Transaction[],month:string)=>transactions.filter(t=>t.date.startsWith(month));
