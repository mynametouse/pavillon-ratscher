// planer: no furniture of the pavilion
import { LATE } from '../core/late.js';
export const ITEMS = [];
export const PLAN = { on: false, sel: null };
window.PLAN = PLAN;
window.PLANNER = {
  ITEMS,
  PLAN,
  applyItem() {},
  saveLayout() {},
  setPlan() {},
  layoutState: () => ({}),
  applyLayout() {},
};
LATE.applyItem = () => {};
