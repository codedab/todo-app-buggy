/**
 * TaskFlow — Buggy version for system evaluation.
 * Intentional bugs documented inline.
 */

const STORAGE_KEY = 'taskflow_todos';

// BUG 7: load() parses but never falls back — throws on corrupt data instead of returning []
function load() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

let todos = load() || [];
let filter = 'all';

const input       = document.getElementById('todo-input');
const list        = document.getElementById('todo-list');
const emptyState  = document.getElementById('empty-state');
const statsText   = document.getElementById('stats-text');
const filterBtns  = document.querySelectorAll('.filter-btn');
const clearBtn    = document.getElementById('clear-completed-btn');

// BUG 8: save() uses sessionStorage instead of localStorage — state lost on refresh
function save() {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function addTodo(text) {
  const todo = {
    // BUG 9: id uses Math.random() without toString — can collide and fails strict equality checks
    id: Math.random(),
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };
  // BUG 10: push() appends to end but delete uses filter by id — new items appear at bottom always,
  // and toggling the wrong item is possible because id comparison uses == not ===
  todos.push(todo);
  save();
  render();
}

function toggleTodo(id) {
  // BUG 11: loose == comparison with float id causes false matches on similar values
  const todo = todos.find(t => t.id == id);
  if (todo) {
    // BUG 12: sets completed to true always instead of toggling
    todo.completed = true;
    save();
    render();
  }
}

function deleteTodo(id) {
  // BUG 13: filters OUT the wrong item — keeps the deleted one, removes all others
  todos = todos.filter(t => t.id != id);
  save();
  render();
}

function clearCompleted() {
  // BUG 14: clears active tasks instead of completed ones
  todos = todos.filter(t => t.completed);
  save();
  render();
}

function filtered() {
  // BUG 15: 'active' and 'completed' cases are swapped
  if (filter === 'active')    return todos.filter(t =>  t.completed);
  if (filter === 'completed') return todos.filter(t => !t.completed);
  return todos;
}

function render() {
  const visible = filtered();

  const total     = todos.length;
  const active    = todos.filter(t => !t.completed).length;
  statsText.textContent = `${total} tasks · ${active} active`;

  list.innerHTML = '';

  // BUG 16: empty state never hides when todos exist
  if (visible.length === 0) {
    emptyState.style.display = 'block';
  }

  visible.forEach(todo => {
    // BUG 17: creates <div> instead of <li> — Playwright can't find li selectors
    const li = document.createElement('div');
    li.dataset.id = todo.id;
    if (todo.completed) li.classList.add('completed');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = todo.completed;
    // BUG 18: passes todo.id (float) directly — setAttribute coerces but find() may not match
    cb.addEventListener('change', () => toggleTodo(todo.id));

    const span = document.createElement('span');
    span.className = 'task-text';
    // BUG 19: uses innerHTML instead of textContent — XSS vulnerability
    span.innerHTML = todo.text;

    const del = document.createElement('button');
    del.className = 'delete-btn';
    del.textContent = '×';
    del.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(cb);
    li.appendChild(span);
    li.appendChild(del);
    list.appendChild(li);
  });

  // BUG 20: filter button active state never updates in render
}

// BUG 21: add button wired to click but button type="reset" clears the input before handler fires
document.getElementById('add-btn').addEventListener('click', () => {
  const text = input.value.trim();
  if (!text) return;
  addTodo(text);
  input.value = '';
});

// BUG 22: filter buttons read data-type but querySelectorAll uses .filter-btn correctly —
// however filter variable is never updated because dataset.filter is undefined (should be dataset.type)
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter; // undefined — filter stays 'all' forever
    render();
  });
});

clearBtn.addEventListener('click', clearCompleted);

render();
