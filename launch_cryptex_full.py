import http.server
import mimetypes
import os
import socketserver
import threading
import webbrowser
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(BASE_DIR, "dist")
PUBLIC_DIR = os.path.join(BASE_DIR, "public")

SPA_ROUTES = {
    "/",
    "/how-it-works",
    "/visualization",
    "/code",
    "/analysis",
    "/compare",
    "/ctr-attack",
    "/team",
}

NAV_BRIDGE_SCRIPT = b"""
<script>
(() => {
  if (window.__cryptexCtrBridgeInstalled) return;
  window.__cryptexCtrBridgeInstalled = true;

  let active = window.location.pathname === '/ctr-attack';
  let overlay = null;
  let savedChildren = [];

  function setNavActiveStyle(linkEl, iconEl, isOn) {
    if (!linkEl) return;
    linkEl.style.color = isOn ? '#00f5a0' : '';
    linkEl.style.backgroundColor = isOn ? 'rgba(0, 245, 160, 0.12)' : '';
    linkEl.style.border = isOn ? '1px solid rgba(0, 245, 160, 0.45)' : '1px solid transparent';
    linkEl.style.boxShadow = isOn ? '0 0 12px rgba(0, 245, 160, 0.25)' : '';
    if (iconEl) iconEl.style.color = isOn ? '#00f5a0' : '#749b95';
  }

  function showSimulation(pushHistory) {
    const main = document.getElementById('main-content');
    if (!main) return;
    active = true;

    if (pushHistory && window.location.pathname !== '/ctr-attack') {
      window.history.pushState({ ctrAttack: true }, '', '/ctr-attack');
    }

    if (!overlay) {
      overlay = document.createElement('section');
      overlay.id = 'cryptex-ctr-attack-host';
      overlay.style.minHeight = '100vh';
      overlay.style.padding = '1rem';

      const wrap = document.createElement('div');
      wrap.style.maxWidth = '80rem';
      wrap.style.margin = '0 auto';

      const iframe = document.createElement('iframe');
      iframe.src = '/aes-ctr-nonce-reuse.html?embed=1';
      iframe.title = 'AES-CTR Nonce Reuse Attack - Interactive Simulation';
      iframe.style.width = '100%';
      iframe.style.height = '1050px';
      iframe.style.border = '0';
      iframe.style.background = 'transparent';
      iframe.style.display = 'block';
      iframe.style.colorScheme = 'dark';

      wrap.appendChild(iframe);
      overlay.appendChild(wrap);

      window.addEventListener('message', (ev) => {
        if (ev.origin !== window.location.origin) return;
        if (ev.data && ev.data.type === 'ctrnr-resize' && typeof ev.data.height === 'number') {
          iframe.style.height = Math.max(780, Math.ceil(ev.data.height) + 28) + 'px';
        }
      });
    }

    if (!main.contains(overlay)) {
      savedChildren = Array.from(main.children);
      savedChildren.forEach((el) => {
        el.dataset.ctrPrevDisplay = el.style.display || '';
        el.style.display = 'none';
      });
      main.appendChild(overlay);
    }

    const navBtn = document.getElementById('cryptex-nav-ctr-link');
    const navIcon = document.getElementById('cryptex-nav-ctr-icon');
    setNavActiveStyle(navBtn, navIcon, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function hideSimulation() {
    if (!active) return;
    active = false;
    const main = document.getElementById('main-content');
    if (main && overlay && main.contains(overlay)) {
      main.removeChild(overlay);
    }
    savedChildren.forEach((el) => {
      if (el && el.style) {
        el.style.display = el.dataset.ctrPrevDisplay || '';
      }
    });
    savedChildren = [];
    const navBtn = document.getElementById('cryptex-nav-ctr-link');
    const navIcon = document.getElementById('cryptex-nav-ctr-icon');
    setNavActiveStyle(navBtn, navIcon, false);
  }

  function injectDesktopNav() {
    const navList = document.querySelector('header[role="navigation"] nav[role="list"]');
    if (!navList || document.getElementById('cryptex-nav-ctr-item')) return;

    const item = document.createElement('div');
    item.id = 'cryptex-nav-ctr-item';
    item.setAttribute('role', 'listitem');

    const link = document.createElement('a');
    link.id = 'cryptex-nav-ctr-link';
    link.href = '/ctr-attack';
    link.className = 'relative px-3 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-neon min-h-[38px] flex items-center gap-2 whitespace-nowrap text-text2 hover:text-white';
    link.style.fontFamily = 'Sora, sans-serif';

    const icon = document.createElement('i');
    icon.id = 'cryptex-nav-ctr-icon';
    icon.className = 'fas fa-shield-virus text-xs relative z-10';
    icon.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.className = 'relative z-10';
    label.textContent = 'CTR Attack';

    link.appendChild(icon);
    link.appendChild(label);

    link.addEventListener('click', (e) => {
      e.preventDefault();
      showSimulation(true);
    });

    item.appendChild(link);

    // Insert right after Compare (before Source Code)
    const items = Array.from(navList.children);
    const compareIdx = items.findIndex((el) => /Compare/i.test(el.textContent || ''));
    if (compareIdx >= 0 && items[compareIdx + 1]) {
      navList.insertBefore(item, items[compareIdx + 1]);
    } else {
      navList.appendChild(item);
    }

    setNavActiveStyle(link, icon, active);
  }

  function injectMobileNav() {
    const sheetNav = document.querySelector('nav[aria-label="Additional navigation"] ul');
    if (!sheetNav || document.getElementById('cryptex-mobile-ctr-item')) return;

    const li = document.createElement('li');
    li.id = 'cryptex-mobile-ctr-item';
    const a = document.createElement('a');
    a.href = '/ctr-attack';
    a.className = 'flex items-center gap-4 px-4 py-3 rounded-xl min-h-[52px] transition-colors duration-150 outline-none text-text2 hover:text-text';
    a.style.fontFamily = 'Sora, sans-serif';
    a.innerHTML = '<i class="fas fa-shield-virus" style="width:20px;text-align:center;"></i><span class="text-sm font-medium">CTR Attack</span>';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const closeBtn = document.querySelector('button[aria-label="Close more navigation"]');
      if (closeBtn) closeBtn.click();
      showSimulation(true);
    });
    li.appendChild(a);
    sheetNav.appendChild(li);
  }

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!target) return;
    if (target.id === 'cryptex-nav-ctr-link' || target.closest('#cryptex-mobile-ctr-item')) return;
    if (active) {
      hideSimulation();
    }
  }, true);

  window.addEventListener('popstate', () => {
    if (window.location.pathname === '/ctr-attack') {
      showSimulation(false);
    } else {
      hideSimulation();
    }
  });

  const observer = new MutationObserver(() => {
    injectDesktopNav();
    injectMobileNav();
    if (active && document.getElementById('main-content') && !document.getElementById('cryptex-ctr-attack-host')) {
      showSimulation(false);
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('DOMContentLoaded', () => {
    injectDesktopNav();
    injectMobileNav();
    if (active) showSimulation(false);
  });
})();
</script>
"""


class CryptExLocalHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        req_path = parsed.path or "/"

        if req_path in SPA_ROUTES:
            self._serve_file(os.path.join(DIST_DIR, "index.html"), inject_bridge=True)
            return

        rel_path = req_path.lstrip("/").replace("/", os.sep)
        dist_candidate = os.path.abspath(os.path.join(DIST_DIR, rel_path))
        public_candidate = os.path.abspath(os.path.join(PUBLIC_DIR, rel_path))

        if dist_candidate.startswith(DIST_DIR) and os.path.isfile(dist_candidate):
            self._serve_file(dist_candidate, inject_bridge=(dist_candidate.endswith("index.html")))
            return

        if public_candidate.startswith(PUBLIC_DIR) and os.path.isfile(public_candidate):
            self._serve_file(public_candidate)
            return

        if "." not in os.path.basename(rel_path):
            self._serve_file(os.path.join(DIST_DIR, "index.html"), inject_bridge=True)
            return

        self.send_error(404, "File not found")

    def _serve_file(self, file_path, inject_bridge=False):
        ctype, _ = mimetypes.guess_type(file_path)
        if file_path.endswith(".js"):
            ctype = "application/javascript; charset=utf-8"
        elif file_path.endswith(".css"):
            ctype = "text/css; charset=utf-8"
        elif file_path.endswith(".html"):
            ctype = "text/html; charset=utf-8"
        elif file_path.endswith(".svg"):
            ctype = "image/svg+xml"
        elif not ctype:
            ctype = "application/octet-stream"

        with open(file_path, "rb") as f:
            data = f.read()

        if inject_bridge and b"</body>" in data:
            data = data.replace(b"</body>", NAV_BRIDGE_SCRIPT + b"</body>", 1)

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):
        print(f"[CryptEx Server] {self.address_string()} - {format % args}")


def create_server():
    socketserver.TCPServer.allow_reuse_address = True
    for port in (8080, 8081, 8088, 0):
        try:
            return socketserver.TCPServer(("127.0.0.1", port), CryptExLocalHandler)
        except OSError:
            continue
    raise RuntimeError("Could not bind any local port.")


def main():
    if not os.path.isfile(os.path.join(DIST_DIR, "index.html")):
        raise FileNotFoundError(f"Missing dist/index.html at {DIST_DIR}")

    with create_server() as httpd:
        port = httpd.server_address[1]
        base_url = f"http://127.0.0.1:{port}"
        app_url = f"{base_url}/"

        print("=" * 64)
        print("  CryptEx - Complete Local Website & Integrated CTR Attack Lab")
        print("=" * 64)
        print(f"  CryptEx Full Website: {app_url}")
        print(f"  Direct CTR Attack:    {base_url}/ctr-attack")
        print("  Press Ctrl+C in this window to stop the server.")
        print("=" * 64)

        threading.Timer(0.6, lambda: webbrowser.open(app_url)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down CryptEx local server...")


if __name__ == "__main__":
    main()
