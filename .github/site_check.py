"""Is the live site exactly what this repository holds? Reads only, needs nothing but Python.
all    after a publish: waits until the new home page is out, then compares every file.
daily  the main pages and a sixth of all other files, a different sixth each day.
Also looks at the redirects, the 404 page, the security certificate and the date the domain is paid until."""
import concurrent.futures as cf, datetime, hashlib, json, os, socket, ssl, sys, time, urllib.error, urllib.request
MODE = sys.argv[1] if len(sys.argv) > 1 else "daily"
HOST = "alienspacex.com"; BASE = os.environ.get("SITE_BASE", f"https://{HOST}"); LOCAL = BASE.startswith("http://localhost")
WAIT = float(os.environ.get("SITE_WAIT", "45"))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = (".html", ".css", ".js", ".json", ".xml", ".txt", ".md", ".svg", ".png", ".jpg", ".ico", ".woff2", ".webmanifest", ".mp3", ".mp4", ".avif", ".webp")
MAIN = ["index.html", "library.html", "investors.html", "world-map.html", "you-decide.html", "who-thinks-like-you.html", "soccer.html", "cricket.html", "baseball.html", "tennis.html",
        "buffett.html", "space/index.html", "evolution/index.html", "economics/index.html", "technology/index.html", "about.html", "privacy.html", "style.css", "sitemap.xml", "feed.xml", "robots.txt", "llms.txt"]
bad, notes = [], []


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None


def get(url, follow=True):
    """status, headers, body; three tries"""
    op = urllib.request.build_opener() if follow else urllib.request.build_opener(Stay)
    for i in range(3):
        try:
            r = op.open(urllib.request.Request(url, headers={"User-Agent": "site-check (own site)", "Cache-Control": "no-cache"}), timeout=30); return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429: return e.code, e.headers, e.read()
            why = f"error {e.code}"
        except Exception as e: why = f"{type(e).__name__}: {str(e)[:80]}"
        time.sleep(2 + 4 * i)
    return why, {}, b""


def url_of(f): return f"{BASE}/" + (f[:-10] if f == "index.html" or f.endswith("/index.html") else f)


def same(f):
    want = open(os.path.join(ROOT, f), "rb").read(); s, _, b = get(url_of(f))
    if s != 200: return f"{f}: {s}"
    return None if hashlib.sha256(b).digest() == hashlib.sha256(want).digest() else f"{f}: differs from the repository"


files = sorted(os.path.relpath(os.path.join(d, x), ROOT) for d, dirs, xs in os.walk(ROOT) for x in xs if x.endswith(KIND) and "/." not in "/" + os.path.relpath(os.path.join(d, x), ROOT) and x not in ("README.md", "LICENSE.md", "404.html"))
if MODE == "all":
    for i in range(20):                                       # GitHub needs a minute or two to put a new version out
        if same("index.html") is None: break
        time.sleep(WAIT)
    todo = files
else:
    k = datetime.date.today().toordinal() % 6; todo = sorted(set(m for m in MAIN if m in files) | set(files[k::6]))
for turn in range(4):                                         # a file that differs gets three more chances: another server may still hold the old one
    with cf.ThreadPoolExecutor(5) as ex: wrong = [(f, w) for f, w in zip(todo, ex.map(same, todo)) if w]
    print(f"{len(todo)} files compared, {len(wrong)} not right")
    todo = [f for f, _ in wrong]
    if not wrong: break
    if turn < 3: time.sleep(WAIT)
bad += [w for _, w in wrong if not w.endswith("error 429")]
busy = sum(w.endswith("error 429") for _, w in wrong)
if busy: notes.append(f"{busy} files not compared: the server asked for a slower pace")   # not a fault of the site
if not LOCAL:
    for u, to in ((f"http://{HOST}/", f"https://{HOST}/"), (f"https://www.{HOST}/", f"https://{HOST}/")):
        s, h, _ = get(u, follow=False)
        if s not in (301, 302, 307, 308) or h.get("Location") != to: bad.append(f"{u} should lead to {to}, but answers {s} {h.get('Location')}")
    try:
        with socket.create_connection((HOST, 443), 20) as c, ssl.create_default_context().wrap_socket(c, server_hostname=HOST) as t:
            days = int((ssl.cert_time_to_seconds(t.getpeercert()["notAfter"]) - time.time()) / 86400); print("certificate: good for", days, "more days")
            if days < 10: bad.append(f"the security certificate ends in {days} days (it should renew by itself 30 days before)")
    except Exception as e: bad.append(f"secure connection: {type(e).__name__} {str(e)[:100]}")
    try:
        d = json.loads(get(f"https://rdap.verisign.com/com/v1/domain/{HOST}")[2]); end = next(e["eventDate"] for e in d["events"] if e["eventAction"] == "expiration")[:10]
        left = (datetime.date.fromisoformat(end) - datetime.date.today()).days; print("domain: paid until", end)
        if left < 30: bad.append(f"the domain is paid only until {end}")
    except Exception as e: notes.append(f"domain date not read ({type(e).__name__})")   # not our site: no alarm
s, _, b = get(f"{BASE}/this-page-does-not-exist-{int(time.time())}")
if s != 404 or b != open(os.path.join(ROOT, "404.html"), "rb").read(): bad.append(f"a page that does not exist should show our own 404 page, but answers {s}")
for n in notes: print("note:", n)
if bad:
    print("\nSOMETHING IS WRONG ON THE LIVE SITE"); [print(" -", x) for x in bad[:60]]; print(f"::error::{len(bad)} thing(s) wrong on the live site, e.g. {bad[0]}"); sys.exit(1)
print("All good.")
