export type QuoteRequest={partnerId:string;items:Array<{productId:string;quantity:number}>};
export type QuoteProductRow={id:string;name:string;priceUzs:string};
export type QuoteResult={
 partnerId:string;currency:'UZS';
 items:Array<{productId:string;name:string;quantity:number;unitPriceUzs:string;lineSubtotalUzs:string}>;
 subtotalUzs:string;orderCreated:false;status:'estimate_only';
};
export class QuoteError extends Error {
 constructor(code:string,status?:number);
 code:string;status:number;
}
export function parseQuoteRequest(raw:unknown):QuoteRequest;
export function buildProductQuote(cart:QuoteRequest,rows:QuoteProductRow[]):QuoteResult;
