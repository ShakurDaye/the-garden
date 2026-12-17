import { phead } from '../../components/ui/ui.js';
import { CONFIG } from '../../config/branding.js';
import { VTEXT } from '../../content/scripture.js';
import { esc } from '../../lib/dom.js';
import { S, V } from '../../lib/store.js';

export function guidelines() {
  const out = !S.user && !V.guest;
  const c = `${phead('Community Guidelines', 1)}<div class="sect stack"><div class="card"><p>The Garden is a place to encourage one another in Christ. These proposed standards protect that purpose. They focus on content and behavior, never on who someone is.</p>
 <div class="vq">${esc(VTEXT['Ephesians 4:29'])}<cite>Ephesians 4:29 · KJV</cite></div>
 <h3>1. Speak with grace</h3><p class="small">No abusive profanity or vulgar language.</p><h3>2. No bullying, harassment or threats</h3><p class="small">Including religious harassment and targeting people for their beliefs or identity.</p><h3>3. No hate speech or discrimination</h3><h3>4. Keep it clean</h3><p class="small">No pornography or sexually explicit content.</p><h3>5. No spam, scams or fraud</h3><h3>6. No promotion of violence</h3><h3>7. Struggles, questions and doubts are welcome</h3><p class="small">Asking sincere questions, expressing doubt, confessing struggles, seeking forgiveness or guidance, and respectfully disagreeing about interpretation are never violations.</p>
 <div class="vq">${esc(VTEXT['Galatians 6:1'])}<cite>Galatians 6:1 · KJV</cite></div><p class="small">Our approach to correction also draws on Matthew 18:15–17: address issues directly, privately first where possible, with a path to restoration.</p>
 <h3>Disciplinary steps (proposed)</h3><ul class="small">${CONFIG.discipline.map(([a, b]) => `<li><b>${a}:</b> ${b}</li>`).join('')}</ul><p class="small muted">Every decision includes an explanation and an appeal option. Permanent bans always require human review.</p></div></div>`;
  return out ? `<div style="max-width:760px;margin:0 auto">${c}</div>` : c;
}
