export type OfferQuoteItem={offerId:string;quantity:number};
export type OfferQuoteRequest={partnerId:string;items:OfferQuoteItem[]};
export type OfferQuoteResult={partnerId:string;currency:'UZS';items:Array<OfferQuoteItem&{name:string;unitPriceUzs:string;lineSubtotalUzs:string}>;subtotalUzs:string;orderCreated:false;status:'estimate_only'};
export class OfferQuoteError extends Error{code:string;status:number;constructor(code:string,status?:number);}
export function parseOfferQuoteRequest(raw:unknown):OfferQuoteRequest;
export function buildOfferQuote(cart:OfferQuoteRequest,rows:unknown[]):OfferQuoteResult;
