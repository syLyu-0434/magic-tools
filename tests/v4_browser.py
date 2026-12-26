"""V4 browser smoke and regression checks. Run locally with Playwright and Chromium.
Use a temporary local origin and a fresh browser context; never change the live site.
"""
import json, pathlib, subprocess, sys, os, re, traceback
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = pathlib.Path(os.environ.get("V4_TEST_RESULTS", str(ROOT / "v4-test-results"))).resolve()
OUT.mkdir(parents=True, exist_ok=True)
PAGES = ["index.html", "lab.html", "notes.html", "teacher-exam.html", "taiwan-map.html", "contact.html", "research-room.html"]
PAGES += sorted(str(p.relative_to(ROOT)).replace("\\", "/") for p in (ROOT / "sim").glob("*.html"))
results = []
def record(name, fn):
    try:
        fn()
        results.append({"test": name, "status": "pass"})
    except Exception as exc:
        results.append({"test": name, "status": "fail", "detail": str(exc)[:1000]})
def check(ok, message):
    if not ok:
        raise AssertionError(message)
def wait_ready(page, base, path):
    response = page.goto(base + path, wait_until="domcontentloaded", timeout=45000)
    check(response is not None and response.ok, "HTTP error: " + path)
    page.wait_for_function("""() => [...document.querySelectorAll('link[rel="stylesheet"][href]')].filter(e=>new URL(e.href,location.href).origin===location.origin).every(e=>e.sheet!==null)""", timeout=15000)
    page.wait_for_timeout(500)
def smoke(page, base, path, size):
    errors = []
    failures = []
    def error(e): errors.append(str(e))
    def fail(request): failures.append(request.url)
    page.on("pageerror", error)
    page.on("requestfailed", fail)
    try:
        wait_ready(page, base, path)
        check(page.locator("h1").count() > 0, "missing heading")
        check("Arial" in page.locator("h1").first.evaluate("el=>getComputedStyle(el).fontFamily"), "shared sans serif heading typography")
        # Reject missing local assets, even when legacy inline styles still render.
        missing = page.evaluate("""async () => {
            const urls = [...document.querySelectorAll('link[rel="stylesheet"][href],script[src]')]
                .map(e => new URL(e.href || e.src, location.href))
                .filter(u => u.origin === location.origin);
            return (await Promise.all(urls.map(async u => {
                try { const r = await fetch(u); return r.ok ? null : u.pathname; }
                catch { return u.pathname; }
            }))).filter(Boolean);
        }""")
        check(not missing, "missing local assets: " + str(missing))
        if page.locator('script[src$="theme-v4.js"]').count():
            check(page.locator("html").get_attribute("data-theme") in ("light", "dark"), "theme script did not initialize")
        if path == "index.html":
            nav_display = page.locator(".archive-nav").evaluate("el=>getComputedStyle(el).display")
            check(nav_display in ("flex", "grid"), "V4 navigation stylesheet missing: " + nav_display)
            check(page.locator(".archive-nav").evaluate("el=>getComputedStyle(el).borderBottomStyle") != "none", "V4 navigation border missing")
            check(page.locator(".archive-hero").evaluate("el=>getComputedStyle(el).display") == "grid", "V4 hero stylesheet missing")
            check(page.evaluate("Math.abs(document.querySelector('main').getBoundingClientRect().left - document.querySelector('.archive-nav').getBoundingClientRect().left) < 2"), "home alignment")
            check(page.locator("#canvas-bg").evaluate("el=>getComputedStyle(el).opacity") == "0", "legacy background visible")
            check(page.locator("body").evaluate("el=>getComputedStyle(el).getPropertyValue('--paper').trim()") != "", "theme tokens missing")
        # Most canvas simulations draw during initialization or on resize.
        for canvas in page.locator("canvas:visible").all():
            box = canvas.bounding_box()
            check(box and box["width"] > 0 and box["height"] > 0, "zero-size canvas")
        if path in ["index.html", "lab.html", "notes.html", "teacher-exam.html", "contact.html", "research-room.html"]:
            check(page.evaluate("document.documentElement.scrollWidth <= innerWidth+3"), "horizontal overflow")
        if path.startswith("sim/"):
            check(page.locator('a[href="../lab.html"]').count() > 0, "missing lab link")
            check("MODE:" in page.locator("body").inner_text(), "missing mode label")
        if path in ["index.html","lab.html","notes.html","teacher-exam.html","taiwan-map.html","contact.html"] or path.startswith("sim/"):
            page.screenshot(path=str(OUT / (size + "-" + path.replace("/", "_") + ".png")), full_page=False, timeout=12000, animations="disabled")
        check(not errors, "; ".join(errors))
    finally:
        if failures:
            results.append({"test": size + " " + path + " external request observations", "status": "observation", "detail": failures})
        page.remove_listener("pageerror", error)
        page.remove_listener("requestfailed", fail)
def desktop_test(page, base):
    wait_ready(page, base, "index.html")
    page.click("#mini")
    check(not page.is_visible("#window"), "minimized")
    page.click("#restore")
    page.click("#journal")
    page.keyboard.press("Escape")
    check(not page.is_visible("#logs"), "journal closed")
    page.locator(".knobs input").first.press("Home")
    page.click(".featured-experiment")
    page.wait_for_url("**/lissajous.html")
    check(page.locator(".knobs input").first.input_value()=="0.01","scope settings")
    page.click(".reset")
    check(page.locator(".knobs input").first.input_value()=="3","reset")
    page.locator(".knobs input").first.press("ArrowRight")
    page.locator(".knobs input").last.press("ArrowRight")
    check(page.locator(".knobs input").first.input_value()=="3.01", "centihertz")
    check(page.locator(".knobs input").last.input_value()=="46", "degree")
    check("100.000 s" in page.inner_text("#trace"), "decimal period")
    check(page.input_value(".rate select")==".05","slow speed")
    page.click(".run")
    check(page.locator(".run").inner_text()=="暫停", "play")
    page.click(".run")

def collision_test(page, base):
    wait_ready(page, base, "sim/collision.html")
    values = page.locator("td")
    check(values.all_text_contents() == ["3.00","0.00","0.00","3.00","3.00","3.00","4.50","4.50"], "elastic exchange")
    page.select_option("#preset", index=1)
    check(values.nth(1).inner_text() == "-2.00", "rebound")
    page.select_option("#preset", index=2)
    page.click("#end")
    check(values.nth(7).inner_text() == "0.00" and page.is_visible("#reveal"), "inelastic")
    page.click("#reset")
    page.locator("#clock").press("ArrowRight")
    check(page.input_value("#clock") == "-499", "seek")
    check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "collision overflow")

def lab_test(page, base):
    wait_ready(page, base, "lab.html")
    check(page.locator("#experiment-grid>a[data-experiment]").count() == 18, "catalogue count")
    page.locator('[data-filter="math"]').click()
    page.locator("#archive-search").fill("Logistic")
    check(page.locator("#experiment-grid>a[data-experiment]:visible").count() == 1, "combined filter")
    check(page.locator("#experiment-grid>a[data-experiment]:visible").get_attribute("data-experiment") == "16", "stable ID")
    page.locator("#archive-search").fill("")
    page.locator('[data-filter="all"]').click()
    check(page.locator("#experiment-grid>a[data-experiment]:visible").count() == 18, "reset filters")
def notes_test(page, base):
    wait_ready(page, base, "notes.html")
    page.locator(".post-card").first.click()
    check(page.locator(".post-card.active").count() == 1, "note selection")
    check(len(page.locator("#post-content").inner_text()) > 30, "note content")
def quiz_test(page, base):
    wait_ready(page, base, "teacher-exam.html")
    page.wait_for_function("Number(document.getElementById('statPool').textContent)>0", timeout=20000)
    page.locator("#startBtn").click()
    page.locator(".choice-btn").first.click()
    page.locator("#nextBtn").click()
    check(page.locator("#ans-count").inner_text().strip() == "1", "answer counter")
def map_test(page, base):
    wait_ready(page, base, "taiwan-map.html")
    page.wait_for_selector("path.county", timeout=45000)
    check(page.locator("path.county").count() >= 22, "county geometry missing")
    page.locator("#zoom-in").click()
    page.locator("#zoom-out").click()
def logistic_test(page, base):
    wait_ready(page, base, "sim/logistic-map.html")
    page.locator("#step").click()
    check(page.locator("#gen").inner_text() == "1", "single step")
    check(abs(float(page.locator("#value").inner_text()) - 3.2*.23*(1-.23)) < 1e-6, "iteration")
    page.locator("#run").click()
    page.wait_for_timeout(500)
    page.locator("#run").click()
    check(int(page.locator("#gen").inner_text()) > 1, "play/pause")
    page.locator("#defaults").click()
    check(page.locator("#gen").inner_text() == "0", "reset")
def physical_chaos_test(page, base):
    wait_ready(page, base, "sim/logistic-map.html")
    check(page.locator("#pend-reference-count").inner_text() == "241", "Poincare reference available on entry")
    chart = page.locator("#pend-poincare")
    check(chart.get_attribute("data-all-points-in-view") == "true", "all initial points within axes")
    strong_bounds = json.loads(chart.get_attribute("data-bounds"))
    check(page.locator("#pend-samples").inner_text() == "0", "live simulation remains at initial state")
    for _ in range(2):
        check(page.locator("#pend-poincare").evaluate("""el=>{const d=el.getContext('2d').getImageData(0,0,el.width,el.height).data;let n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>100&&d[i+2]>d[i]+30&&d[i+2]>d[i+1]+15)n++}return n>20}"""), "Poincare data points actually drawn")
        page.locator('#pend-poincare').screenshot(path=str(OUT / ("poincare-"+str(page.viewport_size["width"])+"-"+page.locator("html").get_attribute("data-theme")+".png")), animations="disabled")
        page.locator("[data-theme-toggle]").click()
    page.locator('[data-pend-drive=".5"]').click()
    weak_bounds = json.loads(chart.get_attribute("data-bounds"))
    check(weak_bounds[1]-weak_bounds[0] < strong_bounds[1]-strong_bounds[0], "periodic orbit automatically zooms in")
    check(chart.get_attribute("data-all-points-in-view") == "true", "all periodic points within axes")
    page.locator("#pend-sample").click()
    check(chart.get_attribute("data-all-points-in-view") == "true", "all reference and live points within axes")
    check(page.locator("#pend-samples").inner_text() == "100", "stroboscopic sample count")
    check(page.locator("#pend-live-count").inner_text() == "100", "live count legend")
    for _ in range(2):
        check(chart.evaluate("""el=>{const d=el.getContext('2d').getImageData(0,0,el.width,el.height).data;let n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>100&&d[i]>d[i+1]+40&&d[i]>d[i+2]+40)n++}return n>20}"""), "red live rings visible")
        page.locator("[data-theme-toggle]").click()
    check(float(page.locator("#pend-separation").inner_text()) < 1e-7, "weak drive converges")
    page.locator('[data-pend-drive="1.2"]').click()
    page.locator("#pend-sample").click()
    check(float(page.locator("#pend-separation").inner_text()) > .01, "strong drive separates")
    check(page.locator("#pend-poincare").is_visible(), "Poincare plot")
    check(chart.get_attribute("data-all-points-in-view") == "true", "all chaotic points within axes")
    page.locator("#pend-reset").click()
    check(page.locator("#pend-samples").inner_text() == "0", "physical reset")
    page.locator("#pend-step").click()
    check(abs(float(page.locator("#pend-time").inner_text()) - 3*3.14159265) < .06, "one drive period")
    check(page.locator("#pend-live-count").inner_text() == "1", "first period yields visible live sample")
def quiz_contrast_test(page, base):
    wait_ready(page, base, "teacher-exam.html")
    for _ in range(2):
        button = page.locator("#startBtn")
        check(button.inner_text().find("開始測驗") >= 0, "start label")
        ratio = button.evaluate("""el=>{const s=getComputedStyle(el);const lum=c=>{const rgb=c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};const a=lum(s.color),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}""")
        check(ratio >= 4.5, "start button contrast " + str(ratio))
        page.locator("[data-theme-toggle]").click()
def contact_test(page, base):
    wait_ready(page, base, "contact.html")
    check(page.locator('button[data-email]').get_attribute("data-email") == "41141204s@gmail.com", "contact address")
    check(page.locator('a[href*="calendly"]').count() == 0, "booking removed")
def plot_theme_test(page, base):
    for path in ["sim/atwood.html","sim/elevator.html","sim/taylor-series.html","sim/logistic-map.html","sim/spring.html","sim/projectile-fit.html"]:
        wait_ready(page, base, path)
        target = page.locator('[data-theme-plot="true"], .logistic-theme canvas').first
        check(target.count() == 1, "missing themed plot " + path)
        before = target.evaluate("el=>getComputedStyle(el).backgroundColor")
        page.locator("[data-theme-toggle]").click()
        page.wait_for_function("""old=>{const el=document.querySelector('[data-theme-plot="true"], .logistic-theme canvas');return el&&getComputedStyle(el).backgroundColor!==old}""", arg=before, timeout=3000)
        page.locator("[data-theme-toggle]").click()
        page.wait_for_function("""old=>{const el=document.querySelector('[data-theme-plot="true"], .logistic-theme canvas');return el&&getComputedStyle(el).backgroundColor===old}""", arg=before, timeout=3000)
def life_test(page, base):
    wait_ready(page, base, "sim/game-of-life.html")
    page.locator("#step").click()
    page.locator("#reset").click()
    page.locator("#world").focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Space")
    check(page.locator("#world").is_visible(), "keyboard board")
def theme_console_test(page, base):
    wait_ready(page, base, "index.html")
    page.evaluate("localStorage.removeItem('magic-tools.theme.v4'); localStorage.removeItem('magic-tools.recent.v4')")
    page.reload(wait_until="domcontentloaded")
    page.locator("#menu-btn").click()
    check(page.locator("#sidebar").get_attribute("aria-hidden") == "false", "console open")
    check(page.locator('[data-theme-select="light"]').inner_text() == "淺色", "light theme label is text only")
    check(page.locator('[data-theme-select="dark"]').inner_text() == "深色", "dark theme label is text only")
    check(page.locator(".console-nav .console-arrow").count() == 6, "six navigation chevrons")
    check(page.locator(".console-nav .console-arrow").first.evaluate("el=>el.textContent==='' && getComputedStyle(el).borderTopStyle==='solid' && el.getBoundingClientRect().width>0"), "CSS chevron instead of emoji")
    check(page.locator("[data-theme-toggle]").inner_text() in ("亮色", "暗色"), "theme toggle has no emoji")

    page.wait_for_function("document.activeElement === document.getElementById('console-close')", timeout=3000)
    check(page.locator("#main-content").evaluate("el=>el.inert"), "modal background inert")
    page.keyboard.press("Shift+Tab")
    check(page.locator("#sys-status").evaluate("el=>el===document.activeElement"), "keyboard previous control")
    page.keyboard.press("Shift+Tab")
    check(page.locator("#pmode-trigger").evaluate("el=>el===document.activeElement"), "keyboard focus wraps")
    page.locator('[data-theme-select="dark"]').click()
    check(page.locator("html").get_attribute("data-theme") == "dark", "dark selected")
    page.screenshot(path=str(OUT / ("console-"+str(page.viewport_size["width"])+"-dark.png")), animations="disabled")
    page.keyboard.press("Escape")
    check(page.locator("#sidebar").get_attribute("aria-hidden") == "true", "Escape closes console")
    check(page.locator("#menu-btn").evaluate("el=>el===document.activeElement"), "focus returned")
    check(not page.locator("#main-content").evaluate("el=>el.inert"), "modal background restored")
    wait_ready(page, base, "lab.html")
    check(page.locator("html").get_attribute("data-theme") == "dark", "theme persisted")
    dark = page.locator("body").evaluate("el=>getComputedStyle(el).backgroundColor")
    page.locator("[data-theme-toggle]").click()
    check(page.locator("html").get_attribute("data-theme") == "light", "light selected")
    page.wait_for_function("(previous) => getComputedStyle(document.body).backgroundColor !== previous", arg=dark, timeout=3000)
    light = page.locator("body").evaluate("el=>getComputedStyle(el).backgroundColor")
    check(dark != light, "appearance changed")
    wait_ready(page, base, "sim/game-of-life.html")
    check(page.locator("html").get_attribute("data-theme") == "light", "simulation persisted")
    page.locator("[data-theme-toggle]").click()
    check(page.locator("html").get_attribute("data-theme") == "dark", "simulation toggle")
    wait_ready(page, base, "index.html")
    check(page.locator("[data-recent-experiment]").get_attribute("href") == "sim/game-of-life.html", "recent experiment")
    check(page.locator(".featured-experiment").get_attribute("href") == "sim/lissajous.html", "feature remains independently accessible")
    page.locator("#menu-btn").click()
    page.locator('[data-theme-select="light"]').click()
    page.screenshot(path=str(OUT / ("console-"+str(page.viewport_size["width"])+"-light.png")), animations="disabled")
    page.locator("#console-close").click()
    check(page.locator("html").get_attribute("data-theme") == "light", "light restored")
    page.screenshot(path=str(OUT / ("theme-"+str(page.viewport_size["width"])+"-light.png")), animations="disabled")
    page.locator("[data-theme-toggle]").click()
    page.screenshot(path=str(OUT / ("theme-"+str(page.viewport_size["width"])+"-dark.png")), animations="disabled")
    page.locator("[data-theme-toggle]").click()

def date_test(browser, base, timestamp, expected):
    with browser.new_context(timezone_id="Asia/Taipei") as context:
        context.add_init_script("""(() => {const RealDate=Date, fixed=RealDate.parse(%s); class FrozenDate extends RealDate {constructor(...a){super(...(a.length?a:[fixed]))} static now(){return fixed}};window.Date=FrozenDate;})()""" % json.dumps(timestamp))
        page = context.new_page()
        wait_ready(page, base, "index.html")
        check(page.locator("#christmas-launch").is_visible() == expected, "home holiday date")
        wait_ready(page, base, "sim/game-of-life.html?holiday=1")
        check(page.locator("#holiday").is_visible() == expected, "life holiday date")
def main():
    server = subprocess.Popen([sys.executable, str(ROOT / "preview.py"), "--no-browser"], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        base = server.stdout.readline().strip()
        check(re.fullmatch(r"http://127\.0\.0\.1:\d+/", base) is not None, "preview launcher failed to start")
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for name, width, height in [("desktop", 1280, 900), ("mobile", 390, 844)]:
                context = browser.new_context(viewport={"width": width,"height": height}, is_mobile=name=="mobile", has_touch=name=="mobile", reduced_motion="reduce")
                page = context.new_page()
                for path in PAGES:
                    record(name+" "+path, lambda path=path: smoke(page,base,path,name))
                for fn in [theme_console_test, lab_test, desktop_test, collision_test, notes_test, quiz_test, map_test, logistic_test, physical_chaos_test, quiz_contrast_test, contact_test, plot_theme_test, life_test]:
                    record(name+" "+fn.__name__, lambda fn=fn: fn(page,base))
                context.close()
            for timestamp, expected in [("2026-12-19T15:59:59Z",False),("2026-12-19T16:00:00Z",True),("2026-12-31T15:59:59Z",True),("2026-12-31T16:00:00Z",False),("2027-12-20T00:00:00Z",False)]:
                record("holiday "+timestamp, lambda ts=timestamp, ex=expected: date_test(browser,base,ts,ex))
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)
        (OUT/"results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding="utf-8")
        for item in results: print(item["status"], item["test"], str(item.get("detail",""))[:500])
    return 1 if any(x["status"]=="fail" for x in results) else 0

if __name__ == "__main__":
    sys.exit(main())
