// Runs generated HTML in a hidden sandboxed iframe and reports script errors.
export type CheckResult = { ok: boolean; errors: string[]; elements: number };

export function checkHtml(html: string, timeoutMs = 2500): Promise<CheckResult> {
  if (!/<html[\s>]/i.test(html) || !/<body[\s>]/i.test(html)) {
    return Promise.resolve({ ok: false, errors: ['The file is not a complete HTML page.'], elements: 0 });
  }
  const token = Math.random().toString(36).slice(2);
  const probe = `<script>(function(){var t=${JSON.stringify(token)},E=[];
window.addEventListener('error',function(e){E.push(String(e.message||e))});
window.addEventListener('unhandledrejection',function(e){E.push('Unhandled promise: '+String(e.reason))});
window.addEventListener('load',function(){setTimeout(function(){parent.postMessage({__check:t,errors:E,elements:document.body?document.body.querySelectorAll('*').length:0},'*')},400)});
})();</script>`;
  const doc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + probe) : probe + html;

  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1024px;height:768px;visibility:hidden';
    let done = false;
    const finish = (r: CheckResult) => {
      if (done) return;
      done = true;
      window.removeEventListener('message', on);
      frame.remove();
      resolve(r);
    };
    const on = (e: MessageEvent) => {
      if (e.data?.__check !== token) return;
      const errors: string[] = e.data.errors || [];
      const elements: number = e.data.elements || 0;
      if (!elements) errors.push('The page rendered nothing.');
      finish({ ok: errors.length === 0, errors, elements });
    };
    window.addEventListener('message', on);
    setTimeout(() => finish({ ok: false, errors: ['The page did not finish loading in time.'], elements: 0 }), timeoutMs);
    frame.srcdoc = doc;
    document.body.appendChild(frame);
  });
}
