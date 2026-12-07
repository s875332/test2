"use strict";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const formMessage = document.querySelector("#form-message");
const taskList = document.querySelector("#task-list");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");
const emptyState = document.querySelector("#empty-state");
const focusTaskSelect = document.querySelector("#focus-task-select");
const testModeInput = document.querySelector("#test-mode");
const timerDisplay = document.querySelector("#timer-display");
const timerStatus = document.querySelector("#timer-status");
const startTimerButton = document.querySelector("#start-timer");
const pauseTimerButton = document.querySelector("#pause-timer");
const resumeTimerButton = document.querySelector("#resume-timer");
const resetTimerButton = document.querySelector("#reset-timer");

const tasks = [];
const defaultDurationMs = 25 * 60 * 1000;
const testDurationMs = 10 * 1000;
let nextTaskId = 1;
let timerState = "idle";
let lockedTaskId = null;
let lockedTestMode = null;
let deadlineAt = null;
let remainingMs = defaultDurationMs;
let timerIntervalId = null;
let timerMessage = "選擇未完成事項後開始，預設 25 分鐘。";

function getSelectedDuration() {
  return testModeInput.checked ? testDurationMs : defaultDurationMs;
}

function formatTime(milliseconds) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderFocusTaskOptions() {
  const selectedId = lockedTaskId === null ? focusTaskSelect.value : String(lockedTaskId);
  const availableTasks = tasks.filter((task) => !task.completed);
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = availableTasks.length ? "請選擇未完成事項" : "沒有未完成事項";
  focusTaskSelect.replaceChildren(placeholder);

  availableTasks.forEach((task) => {
    const option = document.createElement("option");
    option.value = String(task.id);
    option.textContent = task.text;
    focusTaskSelect.append(option);
  });

  focusTaskSelect.value = availableTasks.some((task) => String(task.id) === selectedId)
    ? selectedId
    : "";
}

function renderTimer() {
  timerDisplay.textContent = formatTime(remainingMs);
  timerStatus.textContent = timerMessage;
  focusTaskSelect.disabled = lockedTaskId !== null;
  testModeInput.disabled = lockedTaskId !== null;

  const selectedTask = tasks.find(
    (task) => String(task.id) === focusTaskSelect.value && !task.completed
  );
  startTimerButton.disabled = timerState !== "idle" || !selectedTask;
  pauseTimerButton.disabled = timerState !== "running";
  resumeTimerButton.disabled = timerState !== "paused";
  resetTimerButton.disabled = timerState === "idle";
}

function renderTasks() {
  taskList.replaceChildren();

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.completed) {
      item.classList.add("is-complete");
    }

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.disabled = lockedTaskId === task.id;
    checkbox.setAttribute("aria-label", `${task.text}，標記為${task.completed ? "未完成" : "完成"}`);
    checkbox.addEventListener("change", () => {
      if (lockedTaskId === task.id) {
        checkbox.checked = task.completed;
        return;
      }
      task.completed = checkbox.checked;
      renderTasks();
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.disabled = lockedTaskId === task.id;
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.addEventListener("click", () => {
      if (lockedTaskId === task.id) {
        return;
      }
      const taskIndex = tasks.findIndex((entry) => entry.id === task.id);
      if (taskIndex !== -1) {
        tasks.splice(taskIndex, 1);
        renderTasks();
      }
    });

    item.append(checkbox, text, deleteButton);
    taskList.append(item);
  });

  totalCount.textContent = String(tasks.length);
  remainingCount.textContent = String(tasks.filter((task) => !task.completed).length);
  emptyState.hidden = tasks.length > 0;
  renderFocusTaskOptions();
  renderTimer();
}

function completeTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }

  remainingMs = 0;
  deadlineAt = null;
  timerState = "completed";
  lockedTaskId = null;
  lockedTestMode = null;
  timerMessage = "時間到！本次專注已完成。";
  renderTasks();
}

function updateTimer() {
  if (timerState !== "running" || deadlineAt === null) {
    return;
  }

  remainingMs = Math.max(0, deadlineAt - Date.now());
  if (remainingMs === 0) {
    completeTimer();
    return;
  }

  renderTimer();
}

function startTimer() {
  if (timerState === "running" || timerIntervalId !== null) {
    return;
  }

  if (timerState === "paused") {
    resumeTimer();
    return;
  }

  if (timerState !== "idle") {
    return;
  }

  const selectedTask = tasks.find(
    (task) => String(task.id) === focusTaskSelect.value && !task.completed
  );
  if (!selectedTask) {
    timerMessage = "請先選擇一項未完成事項作為專注目標。";
    renderTimer();
    return;
  }

  lockedTaskId = selectedTask.id;
  lockedTestMode = testModeInput.checked;
  remainingMs = getSelectedDuration();
  deadlineAt = Date.now() + remainingMs;
  timerState = "running";
  timerMessage = "專注計時中，目標任務已鎖定。";
  timerIntervalId = window.setInterval(updateTimer, 250);
  renderTasks();
}

function pauseTimer() {
  if (timerState !== "running") {
    return;
  }

  updateTimer();
  if (timerState !== "running" || deadlineAt === null) {
    return;
  }

  remainingMs = Math.max(0, deadlineAt - Date.now());
  if (remainingMs === 0) {
    completeTimer();
    return;
  }

  window.clearInterval(timerIntervalId);
  timerIntervalId = null;
  deadlineAt = null;
  timerState = "paused";
  timerMessage = "計時已暫停；專注目標與模式仍保持鎖定。";
  renderTimer();
}

function resumeTimer() {
  if (timerState !== "paused" || timerIntervalId !== null) {
    return;
  }

  deadlineAt = Date.now() + remainingMs;
  timerState = "running";
  timerMessage = "專注計時已繼續，目標任務仍保持鎖定。";
  timerIntervalId = window.setInterval(updateTimer, 250);
  renderTimer();
}

function resetTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }

  timerState = "idle";
  lockedTaskId = null;
  lockedTestMode = null;
  deadlineAt = null;
  remainingMs = getSelectedDuration();
  timerMessage = "計時已重設，可以選擇專注目標或開始新一輪。";
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    formMessage.textContent = "請輸入待辦事項後再新增。";
    taskInput.focus();
    return;
  }

  tasks.push({ id: nextTaskId, text, completed: false });
  nextTaskId += 1;
  taskInput.value = "";
  formMessage.textContent = "";
  renderTasks();
  taskInput.focus();
});

taskInput.addEventListener("input", () => {
  if (formMessage.textContent) {
    formMessage.textContent = "";
  }
});

focusTaskSelect.addEventListener("change", renderTimer);

testModeInput.addEventListener("change", () => {
  if (lockedTaskId !== null) {
    testModeInput.checked = lockedTestMode;
    return;
  }

  remainingMs = getSelectedDuration();
  timerMessage = testModeInput.checked
    ? "測試模式已開啟：本輪專注時間為 10 秒。"
    : "標準模式：本輪專注時間為 25 分鐘。";
  renderTimer();
});

startTimerButton.addEventListener("click", startTimer);
pauseTimerButton.addEventListener("click", pauseTimer);
resumeTimerButton.addEventListener("click", resumeTimer);
resetTimerButton.addEventListener("click", resetTimer);

renderTasks();
