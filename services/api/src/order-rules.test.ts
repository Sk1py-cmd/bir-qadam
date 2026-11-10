import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canTransitionOrder, isCompletedSale } from './order-rules.js';
test('order follows allowed progression',()=>{
 assert.equal(canTransitionOrder('pending','accepted'),true);
 assert.equal(canTransitionOrder('accepted','preparing'),true);
 assert.equal(canTransitionOrder('preparing','on_the_way'),true);
 assert.equal(canTransitionOrder('on_the_way','delivered'),true);
});
test('cannot skip delivery or reopen completed orders',()=>{
 assert.equal(canTransitionOrder('pending','delivered'),false);
 assert.equal(canTransitionOrder('delivered','pending'),false);
 assert.equal(canTransitionOrder('cancelled','accepted'),false);
});
test('sales count only after delivery',()=>{
 assert.equal(isCompletedSale('pending'),false);
 assert.equal(isCompletedSale('on_the_way'),false);
 assert.equal(isCompletedSale('delivered'),true);
});
