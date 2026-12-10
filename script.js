'use strict';

// TaskFlow: CRUD operations, filters, delegated events, and localStorage persistence.
const STORAGE_KEY = 'taskflow.tasks.v1';

const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const clearCompletedButton = document.getElementById('clearCompleted');
const filterButtons = document.querySelector('.filters');

let tasks = loadTasks();
let currentFilter = 'all';

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(task =>
      task && typeof task.id === 'string' &&
      typeof task.text === 'string' &&
      typeof task.completed === 'boolean'
    ) : [];
  } catch (error) {
    console.warn('Could not read saved tasks:', error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    alert('Your browser could not save the tasks. Check your storage settings.');
    console.error('Could not save tasks:', error);
  }
}

function createId() {
  return (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addTask(text) {
  const cleanText = text.trim();
  if (!cleanText) return;
  tasks.unshift({
    id: createId(),
    text: cleanText,
    completed: false,
    createdAt: new Date().toISOString()
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  render();
}

function clearCompleted() {
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  render();
}

function formatTime(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getVisibleTasks() {
  if (currentFilter === 'active') return tasks.filter(task => !task.completed);
  if (currentFilter === 'completed') return tasks.filter(task => task.completed);
  return tasks;
}

function render() {
  const visibleTasks = getVisibleTasks();
  const activeCount = tasks.filter(task => !task.completed).length;
  const completedCount = tasks.length - activeCount;

  document.getElementById('totalCount').textContent = tasks.length;
  document.getElementById('activeCount').textContent = activeCount;
  document.getElementById('completedCount').textContent = completedCount;
  document.getElementById('allFilterCount').textContent = tasks.length;
  document.getElementById('remainingText').textContent =
    `${activeCount} ${activeCount === 1 ? 'task' : 'tasks'} left`;

  taskList.replaceChildren();
  emptyState.hidden = visibleTasks.length !== 0;

  visibleTasks.forEach(task => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;
    item.dataset.id = task.id;

    const checkbox = document.createElement('input');
    checkbox.className = 'task-check';
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'active' : 'completed'}`);

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    const time = document.createElement('time');
    time.className = 'task-time';
    time.textContent = formatTime(task.createdAt);

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-button';
    deleteButton.type = 'button';
    deleteButton.dataset.action = 'delete';
    deleteButton.setAttribute('aria-label', `Delete "${task.text}"`);
    deleteButton.title = 'Delete task';
    deleteButton.textContent = '×';

    item.append(checkbox, text, time, deleteButton);
    taskList.append(item);
  });

  filterButtons.querySelectorAll('.filter-button').forEach(button => {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

// Create: submit a new task.
taskForm.addEventListener('submit', event => {
  event.preventDefault();
  addTask(taskInput.value);
  taskInput.value = '';
  taskInput.focus();
});

// Read / Update / Delete: one delegated listener handles all dynamic task rows.
taskList.addEventListener('click', event => {
  const row = event.target.closest('.task-item');
  if (!row) return;
  if (event.target.closest('[data-action="delete"]')) {
    deleteTask(row.dataset.id);
  }
});

taskList.addEventListener('change', event => {
  if (!event.target.matches('.task-check')) return;
  const row = event.target.closest('.task-item');
  if (row) toggleTask(row.dataset.id);
});

// Filter controls use event delegation too.
filterButtons.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  currentFilter = button.dataset.filter;
  render();
});

clearCompletedButton.addEventListener('click', clearCompleted);

// Show today's date in the page header.
const today = new Date();
document.getElementById('todayLabel').textContent =
  today.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
document.getElementById('taskDate').textContent =
  today.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

render();
