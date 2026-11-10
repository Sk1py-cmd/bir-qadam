export const orderStatuses = ['pending','accepted','preparing','on_the_way','delivered','cancelled'] as const;
export type OrderStatus = (typeof orderStatuses)[number];
const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
 pending: ['accepted','cancelled'],
 accepted: ['preparing','cancelled'],
 preparing: ['on_the_way','cancelled'],
 on_the_way: ['delivered'],
 delivered: [],
 cancelled: []
};
export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
 return transitions[from].includes(to);
}
export function isCompletedSale(status: OrderStatus): boolean {
 return status === 'delivered';
}
