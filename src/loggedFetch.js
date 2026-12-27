function log(label, ...details) {
  console.log(label, ...details);
  const time = new Date().toISOString().slice(11, 19);
  const detail = details.join(" ").replace(/https:\/\/\S+/, u => new URL(u).hostname);
  window.dispatchEvent(new CustomEvent("apilog", {
    detail: `${time} ${label} ${detail}`.slice(0, 90),
  }));
}

export async function loggedFetch(url, options) {
  const start = performance.now();
  const ms = () => `${Math.round(performance.now() - start)}ms`;
  log("[API request]", url);

  try {
    const res = await fetch(url, options);
    const body = await res.clone().text();
    log("[API response]", res.status, ms(), url, body);
    return res;
  } catch (err) {
    const label = err.name === "AbortError" ? "[API cancelled]" : "[API failed]";
    log(label, ms(), url, err.message);
    throw err;
  }
}