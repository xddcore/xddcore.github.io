export default {
  fetch(request, env) {
    return env.COUNTER.fetch(request);
  },
};
