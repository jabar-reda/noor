import { state } from '../state/store.js';
import { $ } from '../utils/dom.js';

// يزامن عدّاد الهدف الظاهر مع الحالة (يُستدعى بعد الاستيراد أيضًا، لا في bindEvents فقط).
export function applyGoalUI() {
  const el = $('dailyGoal');
  if (!el) return;
  el.textContent = state.dailyGoal;
  el.setAttribute('aria-valuenow', String(state.dailyGoal));
}
