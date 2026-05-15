// src/services/botControlService.js
let schedulerControls = {
  start: null,
  stop: null,
  isRunning: null
};

function registerSchedulerControls(controls) {
  schedulerControls = {
    ...schedulerControls,
    ...controls
  };
}

function getSchedulerControls() {
  return schedulerControls;
}

module.exports = {
  registerSchedulerControls,
  getSchedulerControls
};
