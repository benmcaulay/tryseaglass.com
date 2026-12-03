// Sends the waitlist form to Supabase's join_waitlist function. The publishable key is meant for
// client code: anonymous callers can run that one function and read nothing.
import { DEFAULT_SOCIAL } from "./social-config.js";
const { url: supabaseUrl, anonKey } = DEFAULT_SOCIAL;

const form = document.getElementById("wl-form");
const input = document.getElementById("wl-email");
const msg = document.getElementById("wl-msg");
const say = (text, kind) => {
  msg.textContent = text;
  msg.className = `msg ${kind}`;
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = input.value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    input.setAttribute("aria-invalid", "true");
    return say("Enter a valid email address.", "err");
  }
  input.removeAttribute("aria-invalid");
  const button = form.querySelector("button");
  button.disabled = true;
  say("Adding you…", "");
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/join_waitlist`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: anonKey },
      body: JSON.stringify({ p_email: email, p_source: new URLSearchParams(location.search).get("ref")?.slice(0, 40) || "site" }),
    });
    if (res.ok) {
      form.reset();
      say("You're on the list. We'll email you when there's room.", "ok");
    } else {
      const body = await res.json().catch(() => ({}));
      say(body.message || "Something went wrong. Try again in a moment.", "err");
    }
  } catch {
    say("Couldn't reach the server. Check your connection and try again.", "err");
  } finally {
    button.disabled = false;
  }
});
