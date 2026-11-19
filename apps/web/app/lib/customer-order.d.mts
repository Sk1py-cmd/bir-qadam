export type CustomerOrderInput={partnerId:string;idempotencyKey:string;recipientName:string;recipientPhone:string;deliveryAddress:string;deliveryNote:string;items:{offerId:string;quantity:number;expectedUnitPriceUzs:string}[]};
export type PricedOrder={items:{offerId:string;name:string;quantity:number;unitPriceUzs:string;lineTotalUzs:string}[];totalUzs:string};
export class CheckoutError extends Error{code:string;status:number;constructor(code:string,status?:number);}
export function parseCustomerOrderRequest(raw:unknown):CustomerOrderInput;
export function payloadDigest(cart:CustomerOrderInput):string;
export function priceValidatedOffers(cart:CustomerOrderInput,rows:unknown[]):PricedOrder;
export const ORDER_STATES:ReadonlyArray<string>;
export function assertOrderTransition(args:{from:string;to:string;actorRole:string;isPartnerOwner?:boolean;isAssignedCourier?:boolean;isBuyer?:boolean;hasDeliveryProof?:boolean}):true;
export function isEarnedCommission(status:string,hasVerifiedDelivery:boolean):boolean;

