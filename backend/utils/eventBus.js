let ioInstance = null;

const registerIO = (io) => {
  ioInstance = io;
};

const emitEvent = (eventName, payload = {}) => {
  if (!ioInstance) return;
  ioInstance.emit(eventName, payload);
};

module.exports = {
  registerIO,
  emitEvent,
};
